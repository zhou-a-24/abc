-- 小小错题侦探 · Supabase 初始化迁移
-- 一个匿名账号 = 一个家庭 = 一个孩子
-- 所有业务表均以 family_id 做行级隔离

create extension if not exists "pgcrypto";

-- ---------- 家庭 ----------
create table if not exists public.families (
  id uuid primary key references auth.users (id) on delete cascade,
  grade smallint not null check (grade between 3 and 6),
  consent_at timestamptz not null default now(),
  consent_version text not null default 'v0.4-2026-11',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 试卷 ----------
create table if not exists public.papers (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  title text not null default '英语练习卷',
  grade smallint not null check (grade between 3 and 6),
  image_path text,
  image_hash text,
  status text not null default 'uploading'
    check (status in ('uploading', 'transcribing', 'transcribe_failed', 'pending_confirm', 'confirmed')),
  all_correct boolean not null default false,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  image_expires_at timestamptz default (now() + interval '7 days'),
  image_deleted_at timestamptz
);

create index if not exists papers_family_confirmed_idx
  on public.papers (family_id, confirmed_at desc);
create index if not exists papers_image_expiry_idx
  on public.papers (image_expires_at)
  where image_deleted_at is null;

-- ---------- 错题条目 ----------
create table if not exists public.paper_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  paper_id uuid not null references public.papers (id) on delete cascade,
  question_no text not null,
  question_type text not null default 'fill',
  question_text text not null default '',
  student_answer text not null default '',
  teacher_mark text not null default '×',
  points_lost numeric(6, 2) check (points_lost is null or points_lost >= 0),
  knowledge_ids text[] not null default '{}',
  cause_evidence jsonb not null default '[]'::jsonb,
  transcription_confidence text not null default 'high'
    check (transcription_confidence in ('high', 'low')),
  confirm_status text not null default 'pending'
    check (confirm_status in ('pending', 'confirmed', 'corrected', 'rejected')),
  source text not null default 'ai' check (source in ('ai', 'parent_manual')),
  confirmed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists paper_items_family_paper_idx
  on public.paper_items (family_id, paper_id);
create index if not exists paper_items_confirm_idx
  on public.paper_items (family_id, confirm_status);

-- ---------- 错因追问 ----------
create table if not exists public.probes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  paper_id uuid not null references public.papers (id) on delete cascade,
  item_id uuid not null references public.paper_items (id) on delete cascade,
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  selected_option_ids text[] not null default '{}',
  status text not null default 'pending'
    check (status in ('pending', 'answered', 'skipped')),
  answered_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists probes_family_status_idx
  on public.probes (family_id, status);

-- ---------- 周报快照 ----------
create table if not exists public.reports (
  id text primary key,
  family_id uuid not null references public.families (id) on delete cascade,
  window_start date not null,
  window_end date not null,
  paper_count integer not null default 0,
  wrong_item_count integer not null default 0,
  unknown_cause_count integer not null default 0,
  groups jsonb not null default '[]'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  source_item_ids text[] not null default '{}',
  data_version text not null,
  generated_at timestamptz not null default now(),
  unique (family_id, window_end, data_version)
);

create index if not exists reports_family_generated_idx
  on public.reports (family_id, generated_at desc);

-- ---------- 匿名行为埋点（不含原始试卷与孩子作答） ----------
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  family_id uuid references public.families (id) on delete cascade,
  event_name text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists analytics_family_time_idx
  on public.analytics_events (family_id, created_at desc);

-- ---------- updated_at ----------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists families_touch on public.families;
create trigger families_touch before update on public.families
  for each row execute function public.touch_updated_at();

drop trigger if exists paper_items_touch on public.paper_items;
create trigger paper_items_touch before update on public.paper_items
  for each row execute function public.touch_updated_at();

-- ---------- RLS ----------
alter table public.families enable row level security;
alter table public.papers enable row level security;
alter table public.paper_items enable row level security;
alter table public.probes enable row level security;
alter table public.reports enable row level security;
alter table public.analytics_events enable row level security;

drop policy if exists families_self on public.families;
create policy families_self on public.families
  for all using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists papers_owner on public.papers;
create policy papers_owner on public.papers
  for all using (family_id = auth.uid()) with check (family_id = auth.uid());

drop policy if exists paper_items_owner on public.paper_items;
create policy paper_items_owner on public.paper_items
  for all using (family_id = auth.uid()) with check (family_id = auth.uid());

drop policy if exists probes_owner on public.probes;
create policy probes_owner on public.probes
  for all using (family_id = auth.uid()) with check (family_id = auth.uid());

drop policy if exists reports_owner on public.reports;
create policy reports_owner on public.reports
  for all using (family_id = auth.uid()) with check (family_id = auth.uid());

drop policy if exists analytics_owner on public.analytics_events;
create policy analytics_owner on public.analytics_events
  for all using (family_id = auth.uid()) with check (family_id = auth.uid());

-- ---------- Storage：私有试卷桶 ----------
insert into storage.buckets (id, name, public)
values ('papers', 'papers', false)
on conflict (id) do nothing;

drop policy if exists papers_storage_read on storage.objects;
create policy papers_storage_read on storage.objects
  for select using (
    bucket_id = 'papers' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists papers_storage_write on storage.objects;
create policy papers_storage_write on storage.objects
  for insert with check (
    bucket_id = 'papers' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists papers_storage_delete on storage.objects;
create policy papers_storage_delete on storage.objects
  for delete using (
    bucket_id = 'papers' and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------- 到期数据清理 ----------
-- 1) 原始试卷图片 7 天到期：删除 Storage 对象并标记
create or replace function public.purge_expired_paper_images()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  purged integer := 0;
  target record;
begin
  for target in
    select id, image_path
    from public.papers
    where image_deleted_at is null
      and image_path is not null
      and image_expires_at < now()
  loop
    delete from storage.objects
    where bucket_id = 'papers' and name = target.image_path;

    update public.papers
    set image_path = null, image_deleted_at = now()
    where id = target.id;

    purged := purged + 1;
  end loop;

  return purged;
end;
$$;

-- 2) 结构化学习数据 90 天到期：级联删除试卷、错题、追问与报告
create or replace function public.purge_expired_learning_data()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  purged integer := 0;
begin
  with deleted as (
    delete from public.papers
    where created_at < now() - interval '90 days'
    returning 1
  )
  select count(*) into purged from deleted;
  return purged;
end;
$$;

-- 若项目已启用 pg_cron，可取消下面的注释，按小时清理：
-- select cron.schedule('purge-paper-images', '15 * * * *', $$select public.purge_expired_paper_images();$$);
-- select cron.schedule('purge-learning-data', '30 3 * * *', $$select public.purge_expired_learning_data();$$);

-- ============================ 表权限 ============================
-- Supabase 默认只对通过 Dashboard/API 建的表授权，这里显式补齐，
-- 保证在 SQL Editor 或通过 Management API 执行迁移后 Data API 仍可读写。
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to authenticated, service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges in schema public
  grant select on tables to anon;
alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;

-- ============================ Realtime ============================
-- 将业务表加入 supabase_realtime 发布，重复执行不会报错。
do $$
declare
  tbl text;
  tables text[] := array[
    'families',
    'papers',
    'paper_items',
    'probes',
    'reports'
  ];
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;

  foreach tbl in array tables loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
    -- 记录完整旧值，便于客户端收到 update / delete 事件时还原数据。
    execute format('alter table public.%I replica identity full', tbl);
  end loop;
end;
$$;
