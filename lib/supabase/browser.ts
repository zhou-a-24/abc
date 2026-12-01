"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function getBrowserClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }
  return client;
}

export async function getAccessToken(): Promise<string> {
  const supabase = getBrowserClient();
  if (!supabase) throw new Error("Supabase 尚未配置，请填写 .env.local");
  const { data } = await supabase.auth.getSession();
  if (data.session?.access_token) return data.session.access_token;
  const { data: anonymous, error } = await supabase.auth.signInAnonymously();
  if (error || !anonymous.session) {
    throw new Error("匿名登录失败，请确认已在 Supabase 开启 Anonymous Sign-ins");
  }
  return anonymous.session.access_token;
}
