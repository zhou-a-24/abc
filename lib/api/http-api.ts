import type {
  AppState,
  Grade,
  Report,
} from "@/lib/domain/types";
import type {
  ConfirmUpdate,
  CreatePaperInput,
  LittleDetectiveApi,
  ManualItemInput,
} from "@/lib/api/types";
import { getAccessToken } from "@/lib/supabase/browser";

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string;
}

async function call<T>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const token = await getAccessToken();
  const response = await fetch("/api/app", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, payload }),
  });
  const json = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !json.success || json.data === undefined) {
    throw new Error(json.error || "服务请求失败");
  }
  return json.data;
}

function toState(data: { state: AppState }): AppState {
  return data.state;
}

class HttpApi implements LittleDetectiveApi {
  readonly mode = "supabase" as const;

  async load(): Promise<AppState | null> {
    return call<{ state: AppState }>("state").then(toState);
  }

  async initFamily(grade: Grade, consentVersion: string): Promise<AppState> {
    return call<{ state: AppState }>("initFamily", { grade, consentVersion }).then(
      toState,
    );
  }

  async updateGrade(grade: Grade): Promise<AppState> {
    return call<{ state: AppState }>("updateGrade", { grade }).then(toState);
  }

  async createPaper(input: CreatePaperInput) {
    return call<{ state: AppState; paperId: string; duplicate: boolean }>(
      "createPaper",
      { ...input },
    );
  }

  async transcribePaper(paperId: string, forceSuccess = false): Promise<AppState> {
    return call<{ state: AppState }>("transcribePaper", {
      paperId,
      forceSuccess,
    }).then(toState);
  }

  async confirmPaper(
    paperId: string,
    updates: ConfirmUpdate[],
    allCorrect: boolean,
  ): Promise<AppState> {
    return call<{ state: AppState }>("confirmPaper", {
      paperId,
      updates,
      allCorrect,
    }).then(toState);
  }

  async addManualItem(paperId: string, input: ManualItemInput): Promise<AppState> {
    return call<{ state: AppState }>("addManualItem", { paperId, input }).then(
      toState,
    );
  }

  async generateProbes(paperId: string): Promise<AppState> {
    return call<{ state: AppState }>("generateProbes", { paperId }).then(toState);
  }

  async saveProbe(
    probeId: string,
    optionIds: string[],
    status: "answered" | "skipped",
  ): Promise<AppState> {
    return call<{ state: AppState }>("saveProbe", {
      probeId,
      optionIds,
      status,
    }).then(toState);
  }

  async generateReport(): Promise<{ state: AppState; report: Report }> {
    return call<{ state: AppState; report: Report }>("generateReport");
  }

  async clearDraft(): Promise<AppState> {
    return call<{ state: AppState }>("clearDraft").then(toState);
  }

  async deleteAllData(): Promise<AppState> {
    return call<{ state: AppState }>("deleteAllData").then(toState);
  }

  async resetDemo(): Promise<AppState> {
    throw new Error("真实模式不支持重置演示数据");
  }
}

export const httpApi = new HttpApi();
