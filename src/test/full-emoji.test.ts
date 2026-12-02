import { describe, expect, it } from "vitest";
import { insertEmojiAtCaret, isSingleEmoji, normalizeEmojiKeyword, unicodeEmojiSchema, resizeEmojiSheet, swipedEmojiCategory, emojiFlagCode, emojiSearchKeywords } from "@/lib/mekong/emoji";
import { nextReaction, reactionSchema, reactionSummary, storedReaction } from "@/lib/mekong/reactions";
import keywords from "@/lib/mekong/emoji/vi-keywords.json";

describe("full Unicode emoji support", () => {
  it.each(["❤️", "👍🏿", "😂", "😮", "😢", "🙏", "🐘", "🍜", "✈️", "⚽", "💡", "♻️", "🇻🇳", "👨‍👩‍👧‍👦", "🏳️‍🌈"])("accepts single emoji %s across reactions", emoji => {
    expect(isSingleEmoji(emoji)).toBe(true);
    expect(unicodeEmojiSchema.safeParse(emoji).success).toBe(true);
    expect(reactionSchema.safeParse(emoji).success).toBe(true);
  });
  it.each(["hello", "❤️👍", "<script>", "", "flag VN"])("rejects non-single emoji %s", value => expect(isSingleEmoji(value)).toBe(false));
  it("inserts at caret rather than appending and restores the correct UTF-16 selection", () => expect(insertEmojiAtCaret("Hello world", "🇻🇳", 6, 6)).toEqual({ value: "Hello 🇻🇳world", caret: 10 }));
  it("replaces selected text without breaking a skin-tone sequence", () => expect(insertEmojiAtCaret("Hello world", "👍🏽", 6, 11)).toEqual({ value: "Hello 👍🏽", caret: 10 }));
  it("does not slice an emoji to bypass the existing text limit", () => expect(insertEmojiAtCaret("abc", "🇻🇳", 3, 3, 5)).toEqual({ value: "abc", caret: 3 }));
  it("groups arbitrary reactions while preserving old rows and one-per-member", () => {
    const summary = reactionSummary([{ user_id: "a", reaction: "love" }, { user_id: "b", reaction: "love", reaction_emoji: "❤️" }, { user_id: "c", reaction: "love", reaction_emoji: "🇻🇳" }, { user_id: "c", reaction: "love", reaction_emoji: "🐘" }]);
    expect(summary.total).toBe(3); expect(summary.counts.get("love")).toBe(2); expect(summary.counts.get("🐘")).toBe(1);
  });
  it("an equivalent legacy/Unicode tap removes rather than changes the reaction", () => expect(nextReaction("love", "❤️").action).toBe("remove"));
  it("an arbitrary reaction uses an additive override, retaining the old schema field", () => expect(storedReaction("🦋")).toEqual({ reaction: "love", reaction_emoji: "🦋" }));
  it("local Vietnamese keywords are searchable with or without accents", () => { expect(keywords["🐘"]).toContain("voi"); expect(normalizeEmojiKeyword("Động vật")).toBe("dong vat"); });
  it("indexes country phrases as individual VI/EN search terms", () => { const keys = emojiSearchKeywords(["United States of America", "Việt Nam"]); expect(keys).toContain("united"); expect(keys).toContain("states"); expect(keys).toContain("viet"); expect(keys).toContain("nam"); });
  it("resizes the sheet within the available viewport and closes on a downward handle swipe", () => { expect(resizeEmojiSheet(380, -500, 844)).toEqual({height:675.2,close:false}); expect(resizeEmojiSheet(380, 240, 844).close).toBe(true); });
  it("horizontal swipes select the next or previous category, but vertical scrolls do not", () => { expect(swipedEmojiCategory(2,9,-80,5)).toBe(3); expect(swipedEmojiCategory(2,9,80,5)).toBe(1); expect(swipedEmojiCategory(2,9,10,100)).toBe(2); expect(swipedEmojiCategory(8,9,-80,0)).toBe(8); });
  it.each([["🇻🇳","VN"],["🇰🇭","KH"],["🇯🇵","JP"],["🇺🇸","US"],["🇫🇷","FR"]])("recognizes the owner's flag %s for local SVG fallback",(emoji,code)=>expect(emojiFlagCode(emoji)).toBe(code));
});