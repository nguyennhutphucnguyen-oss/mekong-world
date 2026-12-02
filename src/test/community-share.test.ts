import { describe, expect, it } from "vitest";
import { canPinMore, chatMessageSchema, firstUrl, sharePostSchema, MAX_PINS, hasUnsavedShareDraft } from "@/lib/mekong/share";
const base = { language: "vi" as const };
describe("Chia sẻ rules", () => {
  it("allows at most three pins", () => { expect(MAX_PINS).toBe(3); expect(canPinMore(2)).toBe(true); expect(canPinMore(3)).toBe(false); });
  it("polls need 2 to 4 options", () => {
    expect(sharePostSchema.safeParse({ ...base, poll: { options: ["A"] } }).success).toBe(false);
    expect(sharePostSchema.safeParse({ ...base, poll: { options: ["A", "B"] } }).success).toBe(true);
    expect(sharePostSchema.safeParse({ ...base, poll: { options: ["A", "B", "C", "D", "E"] } }).success).toBe(false);
  });
  it("rejects an empty post and accepts text, link or reshare alone", () => {
    expect(sharePostSchema.safeParse(base).success).toBe(false);
    expect(sharePostSchema.safeParse({ ...base, body: "Xin chào" }).success).toBe(true);
    expect(sharePostSchema.safeParse({ ...base, link_url: "https://example.com/a" }).success).toBe(true);
    expect(sharePostSchema.safeParse({ ...base, link_url: "javascript:alert(1)" }).success).toBe(false);
    expect(sharePostSchema.safeParse({ ...base, reshare_of: "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f" }).success).toBe(true);
  });
  it("offers public/private for new posts and preserves followers-only edits", () => {
    for (const audience of ["public", "only_me"]) expect(sharePostSchema.safeParse({ ...base, body: "hi", audience }).success).toBe(true);
    expect(sharePostSchema.safeParse({ ...base, body: "hi", audience: "everyone" }).success).toBe(false);
    expect(sharePostSchema.safeParse({ ...base, body: "hi", audience: "followers" }).success).toBe(false);
    expect(sharePostSchema.safeParse({ ...base, id: "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f", body: "hi", audience: "followers" }).success).toBe(true);
  });
  it("finds the first link in text", () => { expect(firstUrl("xem https://vnexpress.net/a, nhé")).toBe("https://vnexpress.net/a"); });
  it("does not discard an unsaved text draft, but an untouched empty composer can collapse", () => {
    const empty = { body: "", feeling: "", link: "", files: 0, media: 0, options: [], audience: "public", location: false };
    expect(hasUnsavedShareDraft(empty)).toBe(false);
    expect(hasUnsavedShareDraft({ ...empty, body: "Chưa đăng" })).toBe(true);
    expect(hasUnsavedShareDraft({ ...empty, files: 1 })).toBe(true);
    expect(hasUnsavedShareDraft({ ...empty, options: ["Một lựa chọn"] })).toBe(true);
  });
  it("retains declared place tags and never accepts location details marked hidden", () => {
    const tagged = { ...base, body: "Chuyến đi", country: "VN", locality: "Sa Đéc", visibility: "public" };
    expect(sharePostSchema.parse(tagged).locality).toBe("Sa Đéc");
    expect(sharePostSchema.safeParse({ ...tagged, visibility: "hidden" }).success).toBe(false);
    expect(sharePostSchema.safeParse({ ...tagged, country: "ZZ" }).success).toBe(false);
  });
  it("limits chat messages to 500 characters", () => {
    expect(chatMessageSchema.safeParse({ country: "VN", body: "x".repeat(500), language: "vi" }).success).toBe(true);
    expect(chatMessageSchema.safeParse({ country: "VN", body: "x".repeat(501), language: "vi" }).success).toBe(false);
  });
});
