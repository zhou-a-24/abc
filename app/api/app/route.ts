import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/supabase/server";
import { handleAction } from "@/lib/server/app-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: string;
      payload?: Record<string, unknown>;
    };
    if (!body.action) {
      return NextResponse.json(
        { success: false, error: "缺少 action" },
        { status: 400 },
      );
    }
    const { userId, client } = await authenticateRequest(request);
    const data = await handleAction(
      body.action,
      body.payload ?? {},
      userId,
      client,
    );
    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "服务异常";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
