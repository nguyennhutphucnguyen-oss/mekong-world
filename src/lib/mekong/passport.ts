import { z } from "zod";
export const rankSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_-]{0,30}$/),
  min: z.number().int().min(0).max(1_000_000_000),
  en: z.string().trim().min(1).max(60), vi: z.string().trim().min(1).max(60),
  frame: z.enum(["explorer", "navigator", "ambassador", "legend"]),
});
export const ranksSchema = z.array(rankSchema).min(1).max(20).superRefine((ranks, ctx) => {
  if (ranks[0]?.min !== 0 || ranks.some((r, i) => i > 0 && r.min <= (ranks[i - 1]?.min ?? 0)) || new Set(ranks.map(r => r.id)).size !== ranks.length)
    ctx.addIssue({ code: "custom", message: "Ranks need unique IDs and increasing thresholds starting at zero" });
});
export type PassportRank = z.infer<typeof rankSchema>;
export const badgeSchema = z.object({
  id: z.enum(["founding_pioneer", "founding_partner"]),
  en: z.string().trim().min(1).max(60), vi: z.string().trim().min(1).max(60),
  active: z.boolean(), min_points: z.number().int().min(0).max(1_000_000_000),
  require_business: z.boolean(), criteria: z.string().trim().max(1000),
});
export function rankProgress(lifetime: number, ranks: PassportRank[]) {
  const rank = [...ranks].reverse().find(r => lifetime >= r.min) ?? ranks[0];
  const next = ranks.find(r => r.min > lifetime);
  return { rank, next, remaining: next ? Math.max(0, next.min - lifetime) : 0,
    percent: next && rank ? Math.min(100, Math.max(0, (lifetime - rank.min) / (next.min - rank.min) * 100)) : 100 };
}
export function pointBalances(entries: { kind: string; amount: number }[]) {
  const lifetime = entries.filter(e => e.kind === "earn").reduce((n, e) => n + e.amount, 0);
  const spent = entries.filter(e => e.kind === "redeem").reduce((n, e) => n + e.amount, 0);
  return { lifetime, redeemable: Math.max(0, lifetime - spent) };
}
export function verifiedStampAllowed(p: { status: string; verified_visit?: boolean; place_id: string | null; is_feedback?: boolean; firsthand_confirmed?: boolean; original_media_verified?: boolean }) {
  return p.status === "published" && p.verified_visit === true && p.is_feedback === true && p.firsthand_confirmed === true && p.original_media_verified === true && !!p.place_id;
}