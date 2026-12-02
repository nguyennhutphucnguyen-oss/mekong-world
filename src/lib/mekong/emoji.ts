import emojiRegex from "emoji-regex";
import { z } from "zod";

/** A single Unicode emoji sequence, including flags, tones and ZWJ families. */
export function isSingleEmoji(value: string): boolean {
  if (!value || value.length > 64) return false;
  const matches = value.match(emojiRegex());
  return matches?.length === 1 && matches[0] === value;
}
export const unicodeEmojiSchema = z.string().refine(isSingleEmoji, "Choose one Unicode emoji");
export function insertEmojiAtCaret(value: string, emoji: string, start: number, end: number, maxLength = Infinity) {
  const from = Math.max(0, Math.min(start, value.length)), to = Math.max(from, Math.min(end, value.length));
  if (value.length - (to - from) + emoji.length > maxLength) return { value, caret: from };
  return { value: value.slice(0, from) + emoji + value.slice(to), caret: from + emoji.length };
}
export const normalizeEmojiKeyword = (value: string) => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
export function emojiSearchKeywords(words: string[]) {
  const parts = words.flatMap(word => [word, ...word.split(/[\s_-]+/)]);
  return [...new Set([...parts, ...parts.map(normalizeEmojiKeyword)])];
}

export function resizeEmojiSheet(startHeight: number, deltaY: number, viewportHeight: number) {
  const minimum = Math.min(220, viewportHeight * .25), maximum = viewportHeight * .8;
  return { height: Math.max(minimum, Math.min(maximum, startHeight - deltaY)), close: deltaY > 80 && startHeight - deltaY < minimum };
}
export function swipedEmojiCategory(current: number, count: number, deltaX: number, deltaY: number) {
  return Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4 ? Math.max(0, Math.min(count - 1, current + (deltaX < 0 ? 1 : -1))) : current;
}
export function emojiFlagCode(value: string): string | null {
  const chars = Array.from(value);
  if (chars.length !== 2 || !chars.every(c => (c.codePointAt(0) ?? 0) >= 0x1f1e6 && (c.codePointAt(0) ?? 0) <= 0x1f1ff)) return null;
  return chars.map(c => String.fromCharCode((c.codePointAt(0) ?? 0) - 0x1f1e6 + 65)).join("");
}