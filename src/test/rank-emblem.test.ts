import { describe, expect, it } from "vitest";
import { explorerRanks } from "@/lib/mekong/explorer";
import { rankLevel } from "@/lib/mekong/identity";
describe("owner-approved eight Explorer ranks", () => {
  it("has exactly the eight approved check-in thresholds", () => expect(explorerRanks.map(r => r.min)).toEqual([0,10,30,50,100,200,300,500]));
  it.each([[0,0],[10,1],[30,2],[50,3],[100,4],[200,5],[300,6],[500,7]])("%i verified places maps to badge index %i", (count, level) => expect(rankLevel(count)).toBe(level));
});
