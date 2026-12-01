import { describe, expect, it } from "vitest";
import { visibleToVisitor, publicHandle } from "@/lib/mekong/public-profile";
describe("public profile visibility", () => {
  it("shows published public posts", () => expect(visibleToVisitor({ status: "published", is_draft: false, media_visibility: "public" })).toBe(true));
  it("hides drafts", () => expect(visibleToVisitor({ status: "published", is_draft: true, media_visibility: "public" })).toBe(false));
  it("hides private and withdrawn media", () => {
    expect(visibleToVisitor({ status: "published", is_draft: false, media_visibility: "private" })).toBe(false);
    expect(visibleToVisitor({ status: "published", is_draft: false, media_visibility: "withdrawn" })).toBe(false);
  });
  it("hides pending or hidden posts", () => {
    expect(visibleToVisitor({ status: "pending", is_draft: false, media_visibility: "public" })).toBe(false);
    expect(visibleToVisitor({ status: "hidden", is_draft: false, media_visibility: "public" })).toBe(false);
  });
  it("prefers the Pi username for the handle", () => {
    expect(publicHandle("william_pi", "explorer_123")).toBe("william_pi");
    expect(publicHandle(null, "explorer_123")).toBe("explorer_123");
  });
});
