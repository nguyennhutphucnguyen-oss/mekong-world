import { z } from "zod";
export const INTERACTION_POINTS = { like: 1, comment: 2, share: 3 } as const;
export const INITIAL_POINTS_PER_PI = 5000;
export const rewardConfigSchema = z.object({
  posting_points: z.number().int().min(0).max(1_000_000),
  points_per_pi: z.number().int().min(1).max(1_000_000_000),
  planned_budget_pi: z.number().min(0).max(1_000_000_000_000),
  reason: z.string().trim().min(10).max(1000),
});
export const rewardReferenceSchema = z.object({ posting_points: z.number(), points_per_pi: z.number().positive(), like_points: z.literal(1), comment_points: z.literal(2), share_points: z.literal(3), redemption_enabled: z.literal(false), payouts_enabled: z.literal(false) });
export function referencePi(points: number, rate: number) { return rate > 0 ? points / rate : null; }
export function normalizeShareEvidence(value: string) {
  const u = new URL(value);
  if (u.protocol !== "https:" || u.username || u.password) throw new Error("Use a secure public share link");
  u.hash = "";
  return u.href;
}
export const shareEvidenceSchema = z.object({ post_id: z.uuid(), evidence_url: z.string().trim().min(10).max(1000).transform(normalizeShareEvidence), note: z.string().trim().max(1000) });
export function commentRewardKey(user: string, body: string) { return `${user}:${body.trim().replace(/\s+/g, " ").toLowerCase()}`; }
export function originalPostingRewardAllowed(p: {status: string; reward_eligible: boolean; is_draft: boolean; media_review_state: string; media_path: string | null; attachments: unknown[]; is_gallery: boolean; forum_country: string | null; firsthand_confirmed: boolean; photo_provenance: {source?: string}}) {
  return p.status === "published" && p.reward_eligible && !p.is_draft && p.media_review_state === "approved" && (!!p.media_path || p.attachments.length > 0) && p.photo_provenance.source !== "external" && ((p.is_gallery || !!p.forum_country) ? p.photo_provenance.source === "original" : p.firsthand_confirmed);
}
