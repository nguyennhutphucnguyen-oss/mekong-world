import { describe, expect, it } from "vitest";
import { emblemMarkup, RANK_THEMES, rankTheme } from "@/components/mekong/rank-emblem";
import { explorerRanks } from "@/lib/mekong/explorer";
describe("rank emblems", () => {
  it("themes align with explorer thresholds", () => expect(RANK_THEMES.map(r => r.min)).toEqual(explorerRanks.map(r => r.min)));
  it("features grow by rank", () => {
    expect(emblemMarkup(0, "x")).not.toContain("<line x1");
    expect(emblemMarkup(1, "x")).toContain("<line x1");
    expect(emblemMarkup(3, "x")).toContain("q6 -5 12 0");
    expect(emblemMarkup(5, "x")).toContain("<ellipse");
    expect(emblemMarkup(6, "x")).toContain("url(#xgoldlegend)");
  });
  it("matches the reference geometry", () => expect(emblemMarkup(0, "")).toContain('points="48.0,26.0 52.6,43.4 70.0,48.0 52.6,52.6 48.0,70.0 43.4,52.6 26.0,48.0 43.4,43.4"'));
  it("profile tone variables", () => expect(rankTheme(6)).toMatchObject({ "--rank-a": "#2E1460", "--rank-b": "#7C4FD6" }));
});
