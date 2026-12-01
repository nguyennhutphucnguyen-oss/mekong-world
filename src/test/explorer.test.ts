import { describe, expect, it } from "vitest";
import { explorerRank, explorerSummary } from "@/lib/mekong/explorer";
describe("Mekong Explorer ranks", () => {
  it.each([[0,"Rookie Explorer"],[9,"Rookie Explorer"],[10,"Discovery Traveler"],[29,"Discovery Traveler"],[30,"Elite Explorer"],[49,"Elite Explorer"],[50,"Pro Explorer"],[99,"Pro Explorer"],[100,"International Explorer"],[199,"International Explorer"],[200,"Global Explorer"],[299,"Global Explorer"],[300,"Discovery Ambassador"],[499,"Discovery Ambassador"],[500,"Legendary Explorer"],[5000,"Legendary Explorer"]])("%i places → %s", (n, name) => {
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
