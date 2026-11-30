import { describe, it, expect } from "vitest";
import { canReadMomentMedia } from "@/lib/mekong/media-access";
describe("Media visibility authorization", () => {
  it("allows private moments only to their author, never a moderator or guest", () => {
    const privateMoment = { status: "published", user_id: "owner", is_draft: true };
    expect(canReadMomentMedia(privateMoment, "owner", false)).toBe(true);
    expect(canReadMomentMedia(privateMoment, "moderator", true)).toBe(false);
    expect(canReadMomentMedia(privateMoment, null, false)).toBe(false);
  });
  it("lets visitors view only published moment media", () => {
    expect(canReadMomentMedia({ status: "published", user_id: "owner" }, null, false)).toBe(true);
    expect(canReadMomentMedia({ status: "pending", user_id: "owner" }, null, false)).toBe(false);
    expect(canReadMomentMedia({ status: "hidden", user_id: "owner" }, null, false)).toBe(false);
  });
  it("allows owners but not other members to view pending media", () => {
    expect(canReadMomentMedia({ status: "pending", user_id: "owner" }, "owner", false)).toBe(true);
    expect(canReadMomentMedia({ status: "pending", user_id: "owner" }, "other", false)).toBe(false);
  });
  it("allows a verified signed-in moderator to preview hidden media", () => {
    expect(canReadMomentMedia({ status: "hidden", user_id: "owner" }, "moderator", true)).toBe(
      true,
    );
    expect(canReadMomentMedia({ status: "hidden", user_id: "owner" }, null, true)).toBe(false);
  });
});
