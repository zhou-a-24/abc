import { describe, expect, it } from "vitest";
import { createSeedState } from "@/lib/mock/seed";
import { buildReport, getWindow, toDateKey } from "@/lib/engine/report";

describe("学情周报引擎", () => {
  it("按错因分组并对总错题数去重", () => {
    const state = createSeedState();
    const report = buildReport({
      familyId: state.family!.id,
      papers: state.papers,
      items: state.items,
      probes: state.probes,
      now: new Date(),
    });

    expect(report.paperCount).toBe(2);
    expect(report.wrongItemCount).toBe(7);
    expect(report.groups).toHaveLength(3);
    expect(report.groups.map((group) => group.tag).sort()).toEqual(
      ["grammar", "reading_locate", "vocab"].sort(),
    );

    const totalGrouped = report.groups.reduce((sum, group) => sum + group.itemCount, 0);
    expect(totalGrouped).toBe(8);

    const vocab = report.groups.find((group) => group.tag === "vocab")!;
    expect(vocab.itemCount).toBe(3);
    expect(vocab.knownPointsLost).toBe(6);
    const grammar = report.groups.find((group) => group.tag === "grammar")!;
    expect(grammar.itemCount).toBe(3);
    expect(grammar.knownPointsLost).toBe(4);
  });

  it("只统计家长已确认的试卷和错题", () => {
    const state = createSeedState();
    const rejected = state.items.map((item, index) =>
      index === 0 ? { ...item, confirmStatus: "rejected" as const } : item,
    );
    const report = buildReport({
      familyId: state.family!.id,
      papers: state.papers,
      items: rejected,
      probes: state.probes,
      now: new Date(),
    });
    expect(report.wrongItemCount).toBe(6);
    expect(report.groups.find((group) => group.tag === "vocab")!.itemCount).toBe(2);
  });

  it("窗口外的试卷不进入报告", () => {
    const state = createSeedState();
    const now = new Date();
    now.setDate(now.getDate() + 30);
    const report = buildReport({
      familyId: state.family!.id,
      papers: state.papers,
      items: state.items,
      probes: state.probes,
      now,
    });
    expect(report.paperCount).toBe(0);
    expect(report.wrongItemCount).toBe(0);
    expect(report.groups).toHaveLength(0);
  });

  it("窗口是包含今天在内的 7 个自然日", () => {
    const now = new Date(2026, 10, 30, 15, 0, 0);
    const { start, end } = getWindow(now);
    expect(toDateKey(start)).toBe("2026-11-24");
    expect(toDateKey(end)).toBe("2026-11-30");
  });

  it("证据不足的错题计入待确认，不强行归类", () => {
    const state = createSeedState();
    const uncertain = state.items.map((item, index) =>
      index === 1 ? { ...item, causeEvidence: [] } : item,
    );
    const report = buildReport({
      familyId: state.family!.id,
      papers: state.papers,
      items: uncertain,
      probes: state.probes,
      now: new Date(),
    });
    expect(report.unknownCauseCount).toBe(1);
    expect(report.wrongItemCount).toBe(7);
  });
});
