import { describe, expect, it } from "vitest";
import { trustedFirst, TRUSTED_REVIEW_MIN_CHECKINS } from "@/lib/mekong/trusted-reviews";
import { explorerRanks } from "@/lib/mekong/explorer";
describe("trusted reviews", () => {
  it("lists high-rank explorer reviews first", () => {
    expect(trustedFirst([{ id: "a" }, { id: "b" }, { id: "c" }], ["c"]).map(p => p.id)).toEqual(["c", "a", "b"]);
  });
  it("threshold is rank 3 Elite Explorer (30 check-ins)", () => {
    expect(TRUSTED_REVIEW_MIN_CHECKINS).toBe(30);
    expect(explorerRanks.find(r => r.min === TRUSTED_REVIEW_MIN_CHECKINS)?.vi).toBe("Nhà Thám Hiểm Ưu Tú");
  });
});
