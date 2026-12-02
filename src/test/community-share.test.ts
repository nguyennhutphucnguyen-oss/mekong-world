import { describe, expect, it } from "vitest";
import { canPinMore, chatMessageSchema, firstUrl, sharePostSchema, MAX_PINS } from "@/lib/mekong/share";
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
  it("supports the three audiences only", () => {
    for (const audience of ["public", "followers", "only_me"]) expect(sharePostSchema.safeParse({ ...base, body: "hi", audience }).success).toBe(true);
    expect(sharePostSchema.safeParse({ ...base, body: "hi", audience: "everyone" }).success).toBe(false);
  });
  it("finds the first link in text", () => { expect(firstUrl("xem https://vnexpress.net/a, nhé")).toBe("https://vnexpress.net/a"); });
  it("limits chat messages to 500 characters", () => {
    expect(chatMessageSchema.safeParse({ country: "VN", body: "x".repeat(500), language: "vi" }).success).toBe(true);
    expect(chatMessageSchema.safeParse({ country: "VN", body: "x".repeat(501), language: "vi" }).success).toBe(false);
  });
});
