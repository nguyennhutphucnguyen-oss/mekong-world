import { describe, expect, it } from "vitest";
import { moderationSchema, publicationStatus } from "@/lib/mekong/moderation";
import { passportSummary } from "@/lib/mekong/validation";

describe("Open community moderation decisions", () => {
  it("automatically publishes safe approved content", () => expect(publicationStatus("approve")).toBe("published"));
  it("keeps rejected content unpublished", () => expect(publicationStatus("reject")).toBe("hidden"));
  it("keeps uncertain or unavailable checks unpublished", () => expect(publicationStatus("review")).toBe("pending"));
  it("rejects malformed or unsupported AI decisions", () => {
    expect(moderationSchema.safeParse({ decision: "approve", reason: "" }).success).toBe(false);
    expect(moderationSchema.safeParse({ decision: "safe", reason: "Looks fine" }).success).toBe(false);
  });
  it("does not grant rewards merely because AI published a post", () => {
    expect(passportSummary([{ status: "published", place_id: "sa-dec", reward_eligible: false }])).toEqual({ points: 0, stamps: 0 });
  });
  it("retains rewards only for separately eligible published contributions", () => {
    expect(passportSummary([{ status: "published", place_id: "sa-dec", reward_eligible: true }, { status: "hidden", place_id: "other", reward_eligible: true }])).toEqual({ points: 10, stamps: 1 });
  });
});