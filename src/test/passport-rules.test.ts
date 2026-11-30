import { describe, expect, it } from "vitest";
import { pointBalances, rankProgress, ranksSchema, verifiedStampAllowed } from "@/lib/mekong/passport";
const ranks = [
  { id: "explorer", min: 0, en: "Explorer", vi: "a", frame: "explorer" as const },
  { id: "navigator", min: 50, en: "Navigator", vi: "b", frame: "navigator" as const },
];
const visit = { status: "published", verified_visit: true, is_feedback: true, firsthand_confirmed: true, original_media_verified: true, place_id: "p" };
describe("Passport rules", () => {
  it("never lowers lifetime Points when Points are redeemed", () => {
    expect(pointBalances([{ kind: "earn", amount: 60 }, { kind: "redeem", amount: 40 }])).toEqual({ lifetime: 60, redeemable: 20 });
  });
  it("ranks from lifetime Points, so redemption keeps the rank", () => expect(rankProgress(60, ranks).rank?.id).toBe("navigator"));
  it("shows progress to the next rank", () => expect(rankProgress(25, ranks)).toMatchObject({ remaining: 25, percent: 50 }));
  it("requires increasing thresholds starting at zero", () => {
    expect(ranksSchema.safeParse([{ ...ranks[0], min: 5 }]).success).toBe(false);
    expect(ranksSchema.safeParse([ranks[0], { ...ranks[1], min: 0 }]).success).toBe(false);
  });
  it("awards stamps only for verified visits", () => {
    expect(verifiedStampAllowed(visit)).toBe(true);
    expect(verifiedStampAllowed({ ...visit, verified_visit: false })).toBe(false);
    expect(verifiedStampAllowed({ ...visit, status: "pending" })).toBe(false);
  });
});
