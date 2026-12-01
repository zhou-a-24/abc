import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AppState,
  CauseTagId,
  Paper,
  PaperItem,
  Probe,
  Report,
} from "@/lib/domain/types";
import type { ConfirmUpdate, ManualItemInput } from "@/lib/api/types";
import { buildReport } from "@/lib/engine/report";
import {
  buildFallbackProbe,
  MAX_PROBES_PER_PAPER,
  selectProbeItems,
} from "@/lib/engine/probes";
import { knowledgeMap } from "@/lib/config";
import { transcribePaperImage, generateAiProbe } from "@/lib/ai/provider";
import { mockTranscription } from "@/lib/ai/mock-transcription";

type Row = Record<string, any>;

const AI_MODE: "ai" | "mock" = process.env.AI_API_KEY ? "ai" : "mock";

const EMPTY: AppState = {
  family: null,
  papers: [],
  items: [],
  probes: [],
  reports: [],
  draft: null,
};

function toPaper(row: Row, imageDataUrl: string | null): Paper {
  return {
    id: row.id,
    familyId: row.family_id,
    title: row.title,
    grade: row.grade,
    imageDataUrl,
    imageHash: row.image_hash,
    status: row.status,
    allCorrect: row.all_correct,
    confirmedAt: row.confirmed_at,
    createdAt: row.created_at,
    imageExpiresAt: row.image_expires_at,
    imageDeletedAt: row.image_deleted_at,
  };
}

function toItem(row: Row): PaperItem {
  return {
    id: row.id,
    familyId: row.family_id,
    paperId: row.paper_id,
    questionNo: row.question_no,
    questionType: row.question_type,
    questionText: row.question_text,
    studentAnswer: row.student_answer,
    teacherMark: row.teacher_mark,
    pointsLost: row.points_lost === null ? null : Number(row.points_lost),
    knowledgeIds: row.knowledge_ids ?? [],
    causeEvidence: row.cause_evidence ?? [],
    transcriptionConfidence: row.transcription_confidence,
    confirmStatus: row.confirm_status,
    source: row.source,
    confirmedAt: row.confirmed_at,
    updatedAt: row.updated_at,
  };
}

function toProbe(row: Row): Probe {
  return {
    id: row.id,
    familyId: row.family_id,
    paperId: row.paper_id,
    itemId: row.item_id,
    prompt: row.prompt,
    options: row.options ?? [],
    selectedOptionIds: row.selected_option_ids ?? [],
    status: row.status,
    answeredAt: row.answered_at,
    createdAt: row.created_at,
  };
}

function toReport(row: Row): Report {
  return {
    id: row.id,
    familyId: row.family_id,
    windowStart: row.window_start,
    windowEnd: row.window_end,
    paperCount: row.paper_count,
    wrongItemCount: row.wrong_item_count,
    unknownCauseCount: row.unknown_cause_count,
    groups: row.groups ?? [],
    recommendations: row.recommendations ?? [],
    sourceItemIds: row.source_item_ids ?? [],
    dataVersion: row.data_version,
    generatedAt: row.generated_at,
  };
}

export async function loadState(
  client: SupabaseClient,
  userId: string,
): Promise<AppState> {
  const { data: family } = await client
    .from("families")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (!family) return { ...EMPTY, aiMode: AI_MODE };

  const [papersRes, itemsRes, probesRes, reportsRes] = await Promise.all([
    client.from("papers").select("*").eq("family_id", userId).order("created_at", { ascending: false }),
    client.from("paper_items").select("*").eq("family_id", userId),
    client.from("probes").select("*").eq("family_id", userId).order("created_at", { ascending: true }),
    client.from("reports").select("*").eq("family_id", userId).order("generated_at", { ascending: false }),
  ]);

  const paperRows = (papersRes.data ?? []) as Row[];
  const signed = await Promise.all(
    paperRows.map(async (row) => {
      if (!row.image_path) return null;
      const { data } = await client.storage
        .from("papers")
        .createSignedUrl(row.image_path, 60 * 60);
      return data?.signedUrl ?? null;
    }),
  );

  const papers = paperRows.map((row, index) => toPaper(row, signed[index]));
  const items = ((itemsRes.data ?? []) as Row[]).map(toItem);
  const probes = ((probesRes.data ?? []) as Row[]).map(toProbe);
  const reports = ((reportsRes.data ?? []) as Row[]).map(toReport);

  const pendingProbe = probes.find((probe) => probe.status === "pending");
  const openPaper = papers.find(
    (paper) => paper.status === "pending_confirm" || paper.status === "transcribe_failed",
  );
  const draft = pendingProbe
    ? { paperId: pendingProbe.paperId, step: "detective" as const, updatedAt: pendingProbe.createdAt }
    : openPaper
      ? { paperId: openPaper.id, step: "confirm" as const, updatedAt: openPaper.createdAt }
      : null;

  return {
    family: {
      id: family.id,
      grade: family.grade,
      consentAt: family.consent_at,
      consentVersion: family.consent_version,
      createdAt: family.created_at,
    },
    papers,
    items,
    probes,
    reports,
    draft,
    aiMode: AI_MODE,
  };
}

function parseDataUrl(dataUrl: string): { buffer: Buffer; contentType: string } {
  const match = /^data:(image\/[a-zA-Z+]+);base64,(.+)$/.exec(dataUrl);
  if (!match) throw new Error("图片格式不正确，请重新上传");
  return { contentType: match[1], buffer: Buffer.from(match[2], "base64") };
}

export async function handleAction(
  action: string,
  payload: Row,
  userId: string,
  client: SupabaseClient,
): Promise<unknown> {
  switch (action) {
    case "state": {
      return { state: await loadState(client, userId) };
    }
    case "initFamily": {
      const grade = Number(payload.grade);
      if (![3, 4, 5, 6].includes(grade)) throw new Error("年级不合法");
      const { error } = await client.from("families").upsert(
        {
          id: userId,
          grade,
          consent_at: new Date().toISOString(),
          consent_version: String(payload.consentVersion ?? "v0.4-2026-11"),
        },
        { onConflict: "id" },
      );
      if (error) throw new Error(error.message);
      return { state: await loadState(client, userId) };
    }
    case "updateGrade": {
      const grade = Number(payload.grade);
      if (![3, 4, 5, 6].includes(grade)) throw new Error("年级不合法");
      const { error } = await client
        .from("families")
        .update({ grade })
        .eq("id", userId);
      if (error) throw new Error(error.message);
      return { state: await loadState(client, userId) };
    }
    case "createPaper": {
      const state = await loadState(client, userId);
      if (!state.family) throw new Error("请先完成监护人授权");
      const imageDataUrl = String(payload.imageDataUrl ?? "");
      const imageHash = String(payload.imageHash ?? "");
      const duplicate = imageHash
        ? state.papers.find((paper) => paper.imageHash === imageHash)
        : undefined;
      if (duplicate) {
        return { state, paperId: duplicate.id, duplicate: true };
      }

      const paperId = crypto.randomUUID();
      const { buffer, contentType } = parseDataUrl(imageDataUrl);
      const path = `${userId}/${paperId}.jpg`;
      const upload = await client.storage
        .from("papers")
        .upload(path, buffer, { contentType, upsert: false });
      if (upload.error) throw new Error(`图片上传失败：${upload.error.message}`);

      const { error } = await client.from("papers").insert({
        id: paperId,
        family_id: userId,
        title: String(payload.title ?? "").trim() || "英语练习卷",
        grade: state.family.grade,
        image_path: path,
        image_hash: imageHash || null,
        status: "transcribing",
      });
      if (error) throw new Error(error.message);

      return {
        state: await loadState(client, userId),
        paperId,
        duplicate: false,
      };
    }
    case "transcribePaper": {
      const paperId = String(payload.paperId);
      const { data: paperRow } = await client
        .from("papers")
        .select("*")
        .eq("id", paperId)
        .eq("family_id", userId)
        .maybeSingle();
      if (!paperRow) throw new Error("找不到这份试卷");

      await client
        .from("papers")
        .update({ status: "transcribing" })
        .eq("id", paperId);

      try {
        let result;
        if (AI_MODE === "mock") {
          // 未配置 AI Key：返回固定的示例转录，用于演示完整链路。
          result = mockTranscription(Number(paperRow.grade));
        } else {
          if (!paperRow.image_path) throw new Error("原图已到期，无法重新识别");
          const file = await client.storage.from("papers").download(paperRow.image_path);
          if (file.error || !file.data) throw new Error("试卷图片读取失败");
          const base64 = Buffer.from(await file.data.arrayBuffer()).toString("base64");
          const dataUrl = `data:image/jpeg;base64,${base64}`;
          result = await transcribePaperImage(dataUrl, Number(paperRow.grade));
        }

        await client
          .from("paper_items")
          .delete()
          .eq("paper_id", paperId)
          .eq("source", "ai");

        if (result.items.length > 0) {
          const rows = result.items.map((item) => ({
            family_id: userId,
            paper_id: paperId,
            question_no: item.questionNo,
            question_type: item.questionType,
            question_text: item.questionText,
            student_answer: item.studentAnswer ?? "",
            teacher_mark: item.teacherMark,
            points_lost: item.pointsLost,
            knowledge_ids: item.knowledgeIds,
            cause_evidence: [],
            transcription_confidence: item.confidence,
            confirm_status: "pending",
            source: "ai",
          }));
          const inserted = await client.from("paper_items").insert(rows);
          if (inserted.error) throw new Error(inserted.error.message);
        }

        await client
          .from("papers")
          .update({ status: "pending_confirm" })
          .eq("id", paperId);
      } catch {
        await client
          .from("papers")
          .update({ status: "transcribe_failed" })
          .eq("id", paperId);
      }

      return { state: await loadState(client, userId) };
    }
    case "confirmPaper": {
      const paperId = String(payload.paperId);
      const updates = (payload.updates ?? []) as ConfirmUpdate[];
      const allCorrect = Boolean(payload.allCorrect);
      const now = new Date().toISOString();

      for (const update of updates) {
        const patch: Row = {
          confirm_status: update.status,
          confirmed_at: update.status === "rejected" ? null : now,
        };
        if (update.questionText !== undefined) patch.question_text = update.questionText;
        if (update.studentAnswer !== undefined) patch.student_answer = update.studentAnswer;
        if (update.pointsLost !== undefined) patch.points_lost = update.pointsLost;
        const { error } = await client
          .from("paper_items")
          .update(patch)
          .eq("id", update.itemId)
          .eq("family_id", userId);
        if (error) throw new Error(error.message);
      }

      await client
        .from("papers")
        .update({ status: "confirmed", all_correct: allCorrect, confirmed_at: now })
        .eq("id", paperId)
        .eq("family_id", userId);

      await client.from("probes").delete().eq("paper_id", paperId);
      if (!allCorrect) {
        await createProbes(client, userId, paperId, payload.grade);
      }
      return { state: await loadState(client, userId) };
    }
    case "addManualItem": {
      const paperId = String(payload.paperId);
      const input = payload.input as ManualItemInput;
      const state = await loadState(client, userId);
      const paper = state.papers.find((item) => item.id === paperId);
      if (!paper) throw new Error("找不到这份试卷");
      const { error } = await client.from("paper_items").insert({
        family_id: userId,
        paper_id: paperId,
        question_no: input.questionNo,
        question_type: "manual",
        question_text: input.questionText?.trim() || "家长补录的错题",
        student_answer: "",
        teacher_mark: "×",
        points_lost: input.pointsLost,
        knowledge_ids: [],
        cause_evidence: [
          {
            tag: input.causeTag,
            source: "paper_observation",
            status: "confirmed",
            evidenceRef: "家长补录",
          },
        ],
        confirm_status: "confirmed",
        source: "parent_manual",
        confirmed_at: new Date().toISOString(),
      });
      if (error) throw new Error(error.message);
      return { state: await loadState(client, userId) };
    }
    case "generateProbes": {
      const paperId = String(payload.paperId);
      await client.from("probes").delete().eq("paper_id", paperId);
      await createProbes(client, userId, paperId, payload.grade);
      return { state: await loadState(client, userId) };
    }
    case "saveProbe": {
      const probeId = String(payload.probeId);
      const optionIds = (payload.optionIds ?? []) as string[];
      const status = payload.status === "skipped" ? "skipped" : "answered";
      const now = new Date().toISOString();
      const { data: probeRow } = await client
        .from("probes")
        .select("*")
        .eq("id", probeId)
        .eq("family_id", userId)
        .maybeSingle();
      if (!probeRow) throw new Error("找不到这条追问");

      await client
        .from("probes")
        .update({
          selected_option_ids: optionIds,
          status,
          answered_at: now,
        })
        .eq("id", probeId);

      if (status === "answered" && optionIds.length > 0) {
        const options = (probeRow.options ?? []) as { id: string; causeTag: CauseTagId }[];
        const tags = Array.from(
          new Set(
            optionIds
              .map((id) => options.find((option) => option.id === id)?.causeTag)
              .filter((tag): tag is CauseTagId => Boolean(tag)),
          ),
        );
        const { data: itemRow } = await client
          .from("paper_items")
          .select("cause_evidence")
          .eq("id", probeRow.item_id)
          .maybeSingle();
        const existing = ((itemRow?.cause_evidence ?? []) as Row[]).filter(
          (evidence) => evidence.source !== "child_self_report",
        );
        await client
          .from("paper_items")
          .update({
            cause_evidence: [
              ...existing,
              ...tags.map((tag) => ({
                tag,
                source: "child_self_report",
                status: "confirmed",
                evidenceRef: probeId,
              })),
            ],
          })
          .eq("id", probeRow.item_id);
      }
      return { state: await loadState(client, userId) };
    }
    case "generateReport": {
      const state = await loadState(client, userId);
      if (!state.family) throw new Error("请先完成监护人授权");
      const report = buildReport({
        familyId: userId,
        papers: state.papers,
        items: state.items,
        probes: state.probes,
        now: new Date(),
      });
      const id = `${report.id}-${userId.slice(0, 8)}`;
      const { data: existing } = await client
        .from("reports")
        .select("*")
        .eq("family_id", userId)
        .eq("window_end", report.windowEnd)
        .eq("data_version", report.dataVersion)
        .maybeSingle();

      if (!existing) {
        await client.from("reports").insert({
          id,
          family_id: userId,
          window_start: report.windowStart,
          window_end: report.windowEnd,
          paper_count: report.paperCount,
          wrong_item_count: report.wrongItemCount,
          unknown_cause_count: report.unknownCauseCount,
          groups: report.groups,
          recommendations: report.recommendations,
          source_item_ids: report.sourceItemIds,
          data_version: report.dataVersion,
        });
      }

      const next = await loadState(client, userId);
      const saved =
        next.reports.find(
          (item) =>
            item.windowEnd === report.windowEnd &&
            item.dataVersion === report.dataVersion,
        ) ?? { ...report, id };
      return { state: next, report: saved };
    }
    case "clearDraft": {
      return { state: await loadState(client, userId) };
    }
    case "deleteAllData": {
      const listed = await client.storage.from("papers").list(userId);
      if (listed.data?.length) {
        await client.storage
          .from("papers")
          .remove(listed.data.map((file) => `${userId}/${file.name}`));
      }
      await client.from("families").delete().eq("id", userId);
      return { state: { ...EMPTY } };
    }
    case "resetDemo": {
      throw new Error("真实模式不支持重置演示数据");
    }
    default:
      throw new Error(`未知操作：${action}`);
  }
}

async function createProbes(
  client: SupabaseClient,
  userId: string,
  paperId: string,
  grade?: number,
) {
  const state = await loadState(client, userId);
  const paper = state.papers.find((item) => item.id === paperId);
  const items = state.items.filter(
    (item) =>
      item.paperId === paperId &&
      (item.confirmStatus === "confirmed" || item.confirmStatus === "corrected"),
  );
  const picked = selectProbeItems(items, MAX_PROBES_PER_PAPER);

  for (const item of picked) {
    const knowledgeNames = item.knowledgeIds
      .map((id) => knowledgeMap[id]?.name)
      .filter((name): name is string => Boolean(name));

    let probe = buildFallbackProbe(item, crypto.randomUUID());
    if (process.env.AI_API_KEY) {
      try {
        const ai = await generateAiProbe({
          questionText: item.questionText,
          studentAnswer: item.studentAnswer,
          knowledgeNames,
          grade: grade ?? paper?.grade ?? 4,
        });
        const options = ai.options.map((option, index) => ({
          id: `o${index + 1}`,
          text: option.text,
          causeTag: option.causeTag,
        }));
        options.push({ id: "unsure", text: "记不清了", causeTag: "other" as CauseTagId });
        probe = { ...probe, prompt: ai.prompt, options };
      } catch {
        // AI 不可用时保留本地备用追问模板
      }
    }

    await client.from("probes").insert({
      id: probe.id,
      family_id: userId,
      paper_id: paperId,
      item_id: item.id,
      prompt: probe.prompt,
      options: probe.options,
      status: "pending",
    });
  }
}
