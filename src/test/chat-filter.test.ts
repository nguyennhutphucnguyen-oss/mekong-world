import { describe, expect, it } from "vitest";
import { chatFilter } from "@/lib/mekong/chat-filter";
import { chatSendSchema, chatAtBottom, mergeChatMessages, WORLD_CHAT_ROOM, CHAT_PAGE_SIZE } from "@/lib/mekong/world-chat";
import { contentTranslationSchema } from "@/lib/mekong/languages";
describe("zero-cost chat policy", () => {
  it("accepts ordinary Vietnamese and English chat", () => { expect(chatFilter("Chào mọi người!", false)).toBeNull(); expect(chatFilter("Hello world!", false)).toBeNull(); });
  it("filters Vietnamese and English banned phrases", () => { expect(chatFilter("đụ mẹ", true)).toBe("banned"); expect(chatFilter("fuck you", true)).toBe("banned"); });
  it("rejects scam requests", () => expect(chatFilter("send me your passphrase", true)).toBe("spam"));
  it("blocks emails and phone numbers", () => { expect(chatFilter("test@example.com", true)).toBe("contact"); expect(chatFilter("+84 901 234 567", true)).toBe("contact"); });
  it("allows no links for accounts younger than three days", () => expect(chatFilter("https://example.com", false)).toBe("link_age"));
  it("allows at most one link", () => { expect(chatFilter("https://example.com", true)).toBeNull(); expect(chatFilter("https://example.com https://example.org", true)).toBe("link_count"); });
  it("rejects chat image fields", () => expect(chatSendSchema.safeParse({ id: "00000000-0000-4000-8000-000000000001", country: WORLD_CHAT_ROOM, body: "Hi", language: "en", image_path: "photo.webp" }).success).toBe(false));
  it("rejects chat in every remote translation endpoint", () => expect(contentTranslationSchema.safeParse({ kind: "chat", id: "00000000-0000-4000-8000-000000000001", target: "vi" }).success).toBe(false));
  it("pages thirty messages at a time", () => expect(CHAT_PAGE_SIZE).toBe(30));
  it("merges missed messages without dropping older history", () => expect(mergeChatMessages([{ id: "a", created_at: "1" }], [{ id: "b", created_at: "2" }]).map(m => m.id)).toEqual(["a", "b"]));
  it("recognizes reading old messages without jumping to bottom", () => { expect(chatAtBottom(20, 500, 200)).toBe(false); expect(chatAtBottom(290, 500, 200)).toBe(true); });
});