import { describe, expect, it } from "vitest";
import { explorerRank, explorerSummary } from "@/lib/mekong/explorer";
describe("Mekong Explorer ranks", () => {
  it.each([[0,"Explorer Junior"],[9,"Explorer Junior"],[10,"Explorer Traveler"],[29,"Explorer Traveler"],[30,"Explorer Advanced"],[49,"Explorer Advanced"],[50,"Explorer Professional"],[99,"Explorer Professional"],[100,"Explorer International"],[199,"Explorer International"],[200,"Explorer Global"],[299,"Explorer Global"],[300,"Explorer Ambassador"],[499,"Explorer Ambassador"],[500,"Explorer Legend"],[5000,"Explorer Legend"]])("%i places → %s", (n, name) => {
    expect(explorerRank(n).rank.en).toBe(name);
  });
  it("shows progress to the next rank", () => {
    expect(explorerRank(25).remaining).toBe(5);
    expect(explorerRank(500).next).toBeUndefined();
  });
  it("counts each verified place once and ignores held or revoked ones", () => {
    const s = explorerSummary([
      { place_id: "a", status: "verified", country_code: "VN", locality: "Can Tho" },
      { place_id: "a", status: "verified", country_code: "VN", locality: "Can Tho" },
      { place_id: "b", status: "verified", country_code: "VN", locality: "can tho" },
      { place_id: "c", status: "flagged", country_code: "FR", locality: "Paris" },
      { place_id: "d", status: "revoked", country_code: "JP", locality: "Kyoto" },
    ]);
    expect(s).toEqual({ places: 2, countries: 1, localities: 1 });
  });
});
