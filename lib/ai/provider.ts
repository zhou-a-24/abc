import { getEnv } from "@/lib/supabase/server";
import {
  probeResultSchema,
  transcriptionSchema,
  type AiProbeResult,
  type TranscriptionResult,
} from "@/lib/ai/schema";

function baseUrl(): string {
  return (process.env.AI_API_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
}

function extractJson(content: string): unknown {
  const cleaned = content
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("AI 返回内容不是 JSON");
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function chat(body: Record<string, unknown>): Promise<string> {
  const response = await fetch(`${baseUrl()}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getEnv("AI_API_KEY")}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    throw new Error(`AI 服务请求失败（${response.status}）`);
  }
  const json = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return json.choices?.[0]?.message?.content ?? "";
}

const VISION_SYSTEM_PROMPT = `你是小学英语试卷的“转录员”，不是老师。
只转录老师已经画在卷面上的批改标记，绝不重新判题、不评分、不补全孩子没写的答案。
如果看不清，confidence 设为 low，字段可返回 null，不要猜测。
knowledgeIds 只能从下列 id 中选，无法判断就给空数组：
spelling, word_meaning, collocation, be_verb, third_person, modal_can, present_simple,
past_simple, present_continuous, plural_noun, personal_pronoun, possessive_pronoun,
article, preposition, there_be, reading_locate。
只输出 JSON，不要输出解释文字。`;

export async function transcribePaperImage(
  imageDataUrl: string,
  grade: number,
): Promise<TranscriptionResult> {
  const model = process.env.AI_VISION_MODEL || "gpt-4o-mini";
  const content = await chat({
    model,
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: VISION_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `这是${grade}年级的英语试卷。请输出 JSON：{"items":[{"questionNo":"3","questionType":"fill","questionText":"...","studentAnswer":"...","teacherMark":"×","pointsLost":2,"knowledgeIds":["..."],"confidence":"high"}]}。pointsLost 只填老师明确写出的失分，没有就填 null。`,
          },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ],
      },
    ],
  });

  return transcriptionSchema.parse(extractJson(content));
}

export async function generateAiProbe(params: {
  questionText: string;
  studentAnswer: string;
  knowledgeNames: string[];
  grade: number;
}): Promise<AiProbeResult> {
  const model = process.env.AI_TEXT_MODEL || "gpt-4o-mini";
  const content = await chat({
    model,
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `你在帮小学${params.grade}年级孩子复盘一道英语错题。
只生成一个关于“当时为什么错”的具体追问，以及 3—4 个孩子能看懂的具体选项。
不评价孩子的能力、态度，不出现“粗心”“不认真”等词，不提供正确答案，不重新讲解题目。
每个选项必须映射到固定标签之一：vocab, grammar, misread, reading_locate, expression, handwriting, unfinished, other。
不要生成“记不清了”，系统会自行追加。只输出 JSON。`,
      },
      {
        role: "user",
        content: `题目：${params.questionText}
孩子作答：${params.studentAnswer || "（空着）"}
涉及知识点：${params.knowledgeNames.join("、") || "未标注"}
请输出 {"prompt":"...","options":[{"text":"...","causeTag":"grammar"}]}`,
      },
    ],
  });

  return probeResultSchema.parse(extractJson(content));
}
