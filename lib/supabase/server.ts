import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`缺少服务端环境变量 ${name}`);
  return value;
}

export function createServiceClient(): SupabaseClient {
  return createClient(
    getEnv("NEXT_PUBLIC_SUPABASE_URL"),
    getEnv("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export async function authenticateRequest(
  request: Request,
): Promise<{ userId: string; client: SupabaseClient }> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7)
    : null;
  if (!token) throw new Error("未登录或登录状态已失效");

  const client = createServiceClient();
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new Error("登录状态已失效，请重新登录");
  return { userId: data.user.id, client };
}
