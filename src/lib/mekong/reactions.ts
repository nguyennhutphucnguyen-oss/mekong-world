import { isSingleEmoji } from "./emoji";
import { z } from "zod";
const LEGACY_REACTIONS = [
  { id: "love", emoji: "❤️", vi: "Yêu thích", en: "Love" },
  { id: "beautiful", emoji: "😍", vi: "Tuyệt đẹp", en: "Beautiful" },
  { id: "haha", emoji: "😂", vi: "Haha", en: "Haha" },
  { id: "wow", emoji: "😮", vi: "Wow", en: "Wow" },
  { id: "amazing", emoji: "🤩", vi: "Tuyệt vời", en: "Amazing" },
  { id: "fire", emoji: "🔥", vi: "Cháy", en: "Fire" },
] as const;
export const REACTIONS = [LEGACY_REACTIONS[0], { id: "👍", emoji: "👍", vi: "Thích", en: "Like" }, LEGACY_REACTIONS[2], LEGACY_REACTIONS[3], { id: "😢", emoji: "😢", vi: "Buồn", en: "Sad" }, { id: "🙏", emoji: "🙏", vi: "Cảm ơn", en: "Thanks" }] as const;
export type ReactionId = string;
export const REACTION_IDS = LEGACY_REACTIONS.map(r => r.id);
export const reactionSchema = z.string().refine(r => REACTION_IDS.some(id => id === r) || isSingleEmoji(r), "Choose one Unicode emoji");
export const reactionOf = (r: string | null | undefined): ReactionId => LEGACY_REACTIONS.find(x => x.emoji === r)?.id ?? (r && (REACTION_IDS.some(id => id === r) || isSingleEmoji(r)) ? r : "love");
export const emojiOf = (r: string | null | undefined) => LEGACY_REACTIONS.find(x => x.id === r)?.emoji ?? (r && isSingleEmoji(r) ? r : "❤️");
export const storedReaction = (r: string) => ({ reaction: LEGACY_REACTIONS.find(x => x.id === r)?.id ?? "love", reaction_emoji: emojiOf(r) });
/** What happens when a member taps a reaction, given their current one (null = none). */
export function nextReaction(current: ReactionId | null, tapped: ReactionId): { action: "add" | "change" | "remove"; reaction: ReactionId | null } {
  if (current === null) return { action: "add", reaction: tapped };
  if (emojiOf(current) === emojiOf(tapped)) return { action: "remove", reaction: null };
  return { action: "change", reaction: tapped };
}
/** One row per member; total equals the like count, top lists the 3 most used emojis. */
export function reactionSummary(rows: { user_id: string; reaction?: string | null; reaction_emoji?: string | null }[]) {
  const byUser = new Map(rows.map(r => [r.user_id, reactionOf(r.reaction_emoji ?? r.reaction)]));
  const counts = new Map<ReactionId, number>();
  for (const r of byUser.values()) counts.set(r, (counts.get(r) ?? 0) + 1);
  return { total: byUser.size, top: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id), counts };
}
