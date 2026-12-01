# 小小错题侦探 · Little Detective

面向小学 3—6 年级学生及家长的 AI 英语学情分析 App。

核心价值：**让家长知道孩子为什么错，让孩子知道接下来补什么。**

- 家长：拍一张老师已批改的英语卷 → AI 只转录批改标记 → 家长确认 → 查看学情周报。
- 孩子：完成最多 5 道「当时为什么错」的追问 → 进入知识探险手册 → 做 5 道不计分自测。
- 产品边界：不重新判题、不评分、不给原卷答案、不做 AI 聊天。

需求与 UI 依据：《Little_Detective_PRD_v0.4.docx》，整理版见 [PRD.md](./PRD.md)，8 张页面参考图在 [docs/ui-references](./docs/ui-references)。

---

## 1. 页面与技术栈

| # | 页面 | 路由 |
| --- | --- | --- |
| 01 | 登录（监护人授权 + 选年级） | `/login` |
| 02 | 主看板 | `/dashboard` |
| 03 | 发布 / 试卷上传 | `/upload` |
| 04 | 家长确认 | `/confirm` |
| 05 | 错题小侦探 | `/detective` |
| 06 | 学情周报 | `/report` |
| 07 | 知识探险手册 | `/knowledge/[id]` |
| 08 | 五道小挑战 | `/practice/[id]` |

技术栈：

- Next.js 15（App Router）+ React 19 + TypeScript strict
- Tailwind CSS 3.4（CSS 变量 + `.glass-card` / `.btn-primary` 等统一组件类）
- Supabase Auth / PostgreSQL / Storage
- Zod（AI 输出校验）、Lucide React（图标）、Vitest（单元测试）

视觉：390 × 844 移动端基准、360—430px 适配、桌面居中手机框；24px 圆角、Glassmorphism（22px 背景模糊、65%—80% 半透明白卡、1px 半透明描边）；Inter + Noto Sans SC；20px 页边距、8px 间距体系；品牌色与 8 类错因固定配色见 [PRD.md](./PRD.md) 第 6 节。小熊侦探为本地 SVG（`components/mascot/DetectiveMascot.tsx`），无外链图片。

---

## 2. 目录结构

```
little-detective/
├── app/                    # 8 个页面 + /api/app 服务端接口
├── components/
│   ├── ui/                 # GlassCard、按钮、进度、状态、Sheet、Toast 等
│   ├── layout/             # AppLayout、StatusBar、PageSkeleton
│   ├── mascot/             # DetectiveMascot（本地 SVG 小熊）
│   ├── business/           # UploadCard、WrongItemCard、CauseCard、KnowledgeChip 等
│   └── providers/          # AppProvider（全局状态、API 选择、Toast）
├── lib/
│   ├── api/                # LittleDetectiveApi 接口、mock-api、http-api
│   ├── ai/                 # Zod Schema、多模态/文本模型调用
│   ├── config/             # 读取 config/*.json
│   ├── domain/             # 领域类型
│   ├── engine/             # 周报、追问、自测的确定性引擎
│   ├── mock/               # 演示种子数据
│   ├── server/             # 真实模式服务端业务编排
│   ├── supabase/           # 浏览器匿名登录、服务端 service role
│   └── utils/              # id/hash、图片压缩
├── config/                 # 6 个业务 JSON 配置
├── supabase/migrations/    # 数据库、RLS、Storage、清理函数
├── tests/                  # Vitest 单元测试
├── docs/ui-references/     # Word 中提取的 8 张 UI 参考图
├── PRD.md
└── .env.example
```

---

## 3. 本地安装与启动

要求 Node.js 20+（已验证 Node 22）。

```bash
cd little-detective
npm install
npm run dev
```

打开 http://localhost:3000 ，默认进入 Mock 演示模式，无需任何 Supabase / AI 密钥。

质量检查命令：

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm test            # Vitest 14 个用例
npm run build       # 生产构建
npm start           # 以生产模式启动
```

---

## 4. Mock 模式（默认启用）

`.env.local` 中 `NEXT_PUBLIC_MOCK_MODE=true` 时：

- **不访问 Supabase、不调用 AI、不上传任何图片到外部**；数据保存在浏览器 `localStorage`（key：`little-detective:v1`）。
- 首次登录会自动写入演示种子：2 份已确认试卷、7 道错题、3 类错因、2 条已答追问、1 份周报（统计窗口随当前日期滚动）。
- 页面右下角固定显示「演示模式 · Mock 数据」标识。
- 刷新页面后登录状态、试卷、追问进度、报告和历史均保留。
- 「设置与数据管理」中可切换年级、恢复演示数据、撤回同意并删除全部数据。

演示路径：

1. `/login` 勾选监护人授权 → 家长快捷登录 → 选四年级 → 开始探索。
2. `/dashboard` 点击「拍一张英语卷」→ `/upload` 选任意本地图片 → 填写名称 → 开始寻找学习线索。
3. 模拟转录约 2 秒后进入 `/confirm`：确认 / 修改 / 移除 / 批量确认 / 手动补录 / 全对确认。
4. 提交后进入 `/detective`：一屏一题、多选、「记不清了」互斥、跳过、稍后继续、完成反馈。
5. 完成后生成周报 `/report`：错因彩色卡、来源区分、≤3 条建议、历史报告、重新生成、知识点下钻。
6. `/knowledge/[id]` 查看知识卡 → `/practice/[id]` 做 5 道题，答案默认隐藏，可「再练 5 道」。

异常场景：

- 试卷名称含「失败」或「fail」时，模拟转录失败，可重试或手动补录。
- 相同图片重复上传会提示并跳转到已有试卷。
- 无数据、零错题、错因待确认均有独立空态。

Mock 与真实模式共用同一套页面与 `LittleDetectiveApi` 接口，切换模式不需要改页面代码。

---

## 5. 环境变量

复制 `.env.example` 为 `.env.local` 后填写：

| 变量 | 用途 | 暴露范围 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目 URL | 浏览器 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 匿名登录用的 anon key | 浏览器 |
| `SUPABASE_SERVICE_ROLE_KEY` | 服务端读写数据库 / Storage | 仅服务端 |
| `AI_API_KEY` | 多模态模型密钥 | 仅服务端 |
| `AI_API_BASE_URL` | OpenAI 兼容接口地址（如 `https://api.openai.com/v1`） | 仅服务端 |
| `AI_VISION_MODEL` | 试卷图片转录模型 | 仅服务端 |
| `AI_TEXT_MODEL` | 生成针对性追问的文本模型 | 仅服务端 |
| `NEXT_PUBLIC_MOCK_MODE` | `true` 演示模式；`false` 真实服务 | 浏览器 |

`.env.local` 已加入 `.gitignore`。真实密钥只允许在服务端使用：浏览器只持有 anon key 与匿名用户 JWT，`/api/app` 在服务端用 service role 操作数据。

---

## 6. 接入 Supabase

1. 在 Supabase 创建项目。
2. **Authentication → Providers → Anonymous Sign-ins** 开启匿名登录。
3. 执行数据库迁移：
   - 方式 A：SQL Editor 粘贴并执行 `supabase/migrations/0001_init.sql`；
   - 方式 B：安装 Supabase CLI 后 `supabase db push`。
4. 迁移会创建：
   - `families`、`papers`、`paper_items`、`probes`、`reports`、`analytics_events` 六张表；
   - 主键、外键、约束、常用索引；
   - 六张表的 RLS：仅 `auth.uid() = family_id`（families 为 `id = auth.uid()`）可读写，家庭之间完全隔离；
   - 显式 `GRANT`：给 `authenticated` / `service_role` 授予 Select/Insert/Update/Delete，并设置默认权限（通过 SQL Editor 建表时 Supabase 不会自动授权，缺这段会出现 `permission denied for table`）；
   - 私有 Storage bucket `papers` 及读写删策略（路径首层必须是用户 ID）；
   - 清理函数 `purge_expired_paper_images()`（7 天原图）与 `purge_expired_learning_data()`（90 天结构化数据）；
   - Realtime：把 `families`、`papers`、`paper_items`、`probes`、`reports` 加入 `supabase_realtime` 发布，并设置 `replica identity full`（可重复执行）。
5. 填写 `.env.local` 的三个 Supabase 变量，并把 `NEXT_PUBLIC_MOCK_MODE` 改为 `false`。
6. 重新启动 `npm run dev`。浏览器首次登录会创建匿名用户，随后写入 `families` 并记录监护人授权时间、授权版本和年级。

> 当前版本前端通过 `/api/app` 读写数据，尚未订阅 Realtime 变更；发布已开启，后续需要多端同步时可直接在客户端订阅 `paper_items` / `probes` / `reports`。

匿名登录说明：账号与本机浏览器绑定，清除浏览器数据或更换设备后可能无法恢复；页面已在登录处明确提示，产品不实现注册、密码和多孩管理。

> 登录文案为「家长快捷登录」，是 Web 版匿名账号，不是微信授权，不伪造微信登录。

---

## 7. 接入 AI 试卷转录

- 服务端调用 OpenAI 兼容的 `POST {AI_API_BASE_URL}/chat/completions`，`AI_VISION_MODEL` 读取试卷图片。
- AI 只做三件事：转录老师已有的批改标记、提取题号/题型/题干/孩子作答/明确失分、给出候选知识点。
- AI 严禁：自行判断答案正误、重新批改、自动评分、补全空白作答、给出原卷答案与解析。
- 输出经 Zod Schema 校验；无法辨认字段置 `null` 或标记低置信度，由家长确认。
- 单次请求有超时与失败处理；失败后试卷标记 `transcribe_failed`，前端提供重试与手动补录。
- 追问优先调用 `AI_TEXT_MODEL`；AI 不可用时自动回退到 `config/fallback-probes.json` 的本地模板。
- 所有 AI 请求均在 `/api/app` 服务端发起，Key 不会进入浏览器。

未配置 AI Key 时有两种运行方式：

- `NEXT_PUBLIC_MOCK_MODE=true`：全站 Mock，数据存 localStorage。
- `NEXT_PUBLIC_MOCK_MODE=false` 且 `AI_API_KEY` 为空：数据写真实 Supabase，转录使用 `lib/ai/mock-transcription.ts` 的固定示例题目，页面右下角显示「真实数据库 · 示例转录」，不会把示例结果当作真实 AI 分析。配置 `AI_API_KEY` 后该标识消失，自动切换为真实多模态转录。

---

## 8. 到期数据清理

迁移内已提供两个 `security definer` 函数，可在 SQL Editor 手动执行：

```sql
select public.purge_expired_paper_images();
select public.purge_expired_learning_data();
```

自动清理（项目启用 pg_cron 后取消迁移文件末尾注释并执行）：

```sql
-- 每小时清理到期原图
select cron.schedule('purge-paper-images', '15 * * * *', $$select public.purge_expired_paper_images();$$);
-- 每天 03:30 清理超过 90 天的结构化学习数据
select cron.schedule('purge-learning-data', '30 3 * * *', $$select public.purge_expired_learning_data();$$);
```

也可在 Supabase Dashboard 的 Cron / Scheduled Functions 中按同样周期调用。

---

## 9. 部署

1. 推送到 Git 仓库，在 Vercel 新建项目并导入。
2. 在 Vercel 配置与 `.env.local` 相同的环境变量（`SUPABASE_SERVICE_ROLE_KEY`、`AI_API_KEY` 只配置为服务端变量，不要加 `NEXT_PUBLIC_` 前缀）。
3. `NEXT_PUBLIC_MOCK_MODE` 生产环境设为 `false`。
4. 部署后确认 Supabase 匿名登录、Storage bucket、RLS 与清理任务均已生效。
5. 本地验证生产包：`npm run build && npm start`。

---

## 10. MVP 边界

不包含：原卷自动判题/批改/评分、原卷答案与互动讲题、AI 聊天机器人、其他学科、阅读/听力/作文/应用题自测、固定每周问卷、自动周报与推送、传统错题本、多孩管理、会员付费、积分排行榜、社交发布点赞评论、外部题库抓取。

---

## 11. 上线前仍需核实

- 儿童个人信息保护相关的监护人同意流程、隐私政策与儿童说明文本需法务复核，并按实际运营主体补充备案信息。
- AI 模型供应商的儿童数据处理条款、数据保留期限、是否用于训练、跨境传输与删除机制需在正式上线前书面确认。
- 匿名账号在清除浏览器数据/更换设备后的找回策略需在隐私政策中清晰披露。
- 原图 7 天、结构化数据 90 天、删除请求 72 小时完成等承诺需在正式环境通过监控与日志验证。
- 日志脱敏需在部署环境复核：不得记录原始试卷、孩子作答与错因自述。
