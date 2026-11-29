import { describe, it, expect } from "vitest";
import {
  memberActionAllowed,
  memberActionSchema,
  memberListSchema,
} from "@/lib/mekong/admin-validation";
const member = { id: "00000000-0000-4000-8000-000000000002", protected: false, suspended: false };
const actor = "00000000-0000-4000-8000-000000000001";
describe("Founder management rules", () => {
  it("reserves account suspension for the founder", () => {
    expect(memberActionAllowed(false, actor, member, "suspend")).toBe(false);
    expect(memberActionAllowed(true, actor, member, "suspend")).toBe(true);
  });
  it("reserves role changes for the founder", () => {
    expect(memberActionAllowed(false, actor, member, "grant_admin")).toBe(false);
    expect(memberActionAllowed(true, actor, member, "grant_admin")).toBe(true);
  });
  it("protects the founder account from changes", () => {
    expect(memberActionAllowed(true, actor, { ...member, protected: true }, "revoke_admin")).toBe(
      false,
    );
  });
  it("prevents changing the current actor", () => {
    expect(memberActionAllowed(true, member.id, member, "suspend")).toBe(false);
  });
  it("requires restoration before granting suspended members administrator access", () => {
    expect(memberActionAllowed(true, actor, { ...member, suspended: true }, "grant_admin")).toBe(
      false,
    );
    expect(memberActionAllowed(true, actor, { ...member, suspended: true }, "restore")).toBe(true);
  });
  it("requires a reason for auditable changes", () => {
    expect(
      memberActionSchema.safeParse({ user_id: member.id, action: "suspend", reason: "" }).success,
    ).toBe(false);
    expect(
      memberActionSchema.parse({ user_id: member.id, action: "suspend", reason: "Review report" })
        .reason,
    ).toBe("Review report");
  });
  it("validates member profile changes", () => {
    expect(
      memberActionSchema.safeParse({
        user_id: member.id,
        action: "edit_profile",
        reason: "Correction",
      }).success,
    ).toBe(false);
    expect(
      memberActionSchema.safeParse({
        user_id: member.id,
        action: "edit_profile",
        reason: "Correction",
        profile: { username: "", country: "Vietnam", bio: "" },
      }).success,
    ).toBe(false);
  });
  it("rejects negative pagination offsets", () => {
    expect(memberListSchema.safeParse({ search: "", page: -1, filter: "all" }).success).toBe(false);
    expect(memberListSchema.parse({ search: "", page: 0, filter: "suspended" }).page).toBe(0);
  });
});
