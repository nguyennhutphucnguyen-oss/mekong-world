export const REACTIONS = [
  { id: "love", emoji: "❤️", vi: "Yêu thích", en: "Love" },
  { id: "beautiful", emoji: "😍", vi: "Tuyệt đẹp", en: "Beautiful" },
  { id: "haha", emoji: "😂", vi: "Haha", en: "Haha" },
  { id: "wow", emoji: "😮", vi: "Wow", en: "Wow" },
  { id: "amazing", emoji: "🤩", vi: "Tuyệt vời", en: "Amazing" },
  { id: "fire", emoji: "🔥", vi: "Cháy", en: "Fire" },
] as const;
export type ReactionId = (typeof REACTIONS)[number]["id"];
export const REACTION_IDS = REACTIONS.map(r => r.id) as [ReactionId, ...ReactionId[]];
export const reactionOf = (r: string | null | undefined): ReactionId => (REACTION_IDS as string[]).includes(r ?? "") ? (r as ReactionId) : "love";
export const emojiOf = (r: string | null | undefined) => REACTIONS.find(x => x.id === reactionOf(r))!.emoji;
/** What happens when a member taps a reaction, given their current one (null = none). */
export function nextReaction(current: ReactionId | null, tapped: ReactionId): { action: "add" | "change" | "remove"; reaction: ReactionId | null } {
  if (current === null) return { action: "add", reaction: tapped };
  if (current === tapped) return { action: "remove", reaction: null };
  return { action: "change", reaction: tapped };
}
/** One row per member; total equals the like count, top lists the 3 most used emojis. */
export function reactionSummary(rows: { user_id: string; reaction?: string | null }[]) {
  const byUser = new Map(rows.map(r => [r.user_id, reactionOf(r.reaction)]));
  const counts = new Map<ReactionId, number>();
  for (const r of byUser.values()) counts.set(r, (counts.get(r) ?? 0) + 1);
  return { total: byUser.size, top: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id), counts };
}
