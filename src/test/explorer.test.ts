import { describe, expect, it } from "vitest";
import { explorerRank, explorerSummary } from "@/lib/mekong/explorer";
describe("Mekong Explorer ranks", () => {
  it.each([[0,"Explorer"],[9,"Explorer"],[10,"Traveler"],[29,"Traveler"],[30,"Adventurer"],[49,"Adventurer"],[50,"Voyager"],[99,"Voyager"],[100,"World Explorer"],[199,"World Explorer"],[200,"Global Voyager"],[299,"Global Voyager"],[300,"Legendary Explorer"],[5000,"Legendary Explorer"]])("%i places → %s", (n, name) => {
    expect(explorerRank(n).rank.en).toBe(name);
  });
  it("shows progress to the next rank", () => {
    expect(explorerRank(25).remaining).toBe(5);
    expect(explorerRank(300).next).toBeUndefined();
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
