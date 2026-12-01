import { describe, expect, it } from "vitest";
import { createSeedState } from "@/lib/mock/seed";
import {
  buildFallbackProbe,
  probeResultTags,
  selectProbeItems,
  toggleProbeOption,
  UNSURE_OPTION_ID,
} from "@/lib/engine/probes";

describe("错题小侦探追问", () => {
  it("每份试卷最多生成 5 道追问", () => {
    const state = createSeedState();
    const items = Array.from({ length: 8 }, (_, index) => ({
      ...state.items[0],
      id: `item-${index}`,
      causeEvidence: [],
    }));
    expect(selectProbeItems(items)).toHaveLength(5);
  });

  it("只为尚未确认错因的错题生成追问", () => {
    const state = createSeedState();
    const items = state.items;
    const selected = selectProbeItems(items);
    const confirmedIds = new Set(
      items
        .filter((item) => item.causeEvidence.some((e) => e.status === "confirmed"))
        .map((item) => item.id),
    );
    expect(selected.every((item) => !confirmedIds.has(item.id))).toBe(true);
  });

  it("追问一定包含「记不清了」，且与其他选项互斥", () => {
    const state = createSeedState();
    const item = { ...state.items[0], causeEvidence: [] };
    const probe = buildFallbackProbe(item, "probe-test");
    expect(probe.options.map((option) => option.id)).toContain(UNSURE_OPTION_ID);
    expect(probe.options.length).toBeGreaterThanOrEqual(4);
    expect(probe.options.length).toBeLessThanOrEqual(5);

    let selected = toggleProbeOption(probe, "v1");
    selected = toggleProbeOption({ ...probe, selectedOptionIds: selected }, "v2");
    expect(selected).toEqual(["v1", "v2"]);

    selected = toggleProbeOption({ ...probe, selectedOptionIds: selected }, UNSURE_OPTION_ID);
    expect(selected).toEqual([UNSURE_OPTION_ID]);

    selected = toggleProbeOption({ ...probe, selectedOptionIds: selected }, "v1");
    expect(selected).toEqual(["v1"]);
  });

  it("多选选项映射到固定的错因标签", () => {
    const state = createSeedState();
    const item = { ...state.items[0], causeEvidence: [] };
    const probe = buildFallbackProbe(item, "probe-test");
    const grammarOption = probe.options.find((option) => option.causeTag === "grammar");
    const vocabOption = probe.options.find((option) => option.causeTag === "vocab");
    expect(grammarOption).toBeDefined();
    expect(vocabOption).toBeDefined();
    if (!grammarOption || !vocabOption) return;

    const tags = probeResultTags({
      ...probe,
      selectedOptionIds: [grammarOption.id, vocabOption.id],
    });
    expect(tags.sort()).toEqual(["grammar", "vocab"]);
  });

  it("空作答优先归入「未完成」追问", () => {
    const state = createSeedState();
    const item = {
      ...state.items[0],
      studentAnswer: "",
      causeEvidence: [],
      knowledgeIds: [],
    };
    const probe = buildFallbackProbe(item, "probe-blank");
    expect(probe.options.some((option) => option.causeTag === "unfinished")).toBe(true);
  });
});
