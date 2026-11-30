import { z } from "zod";
export const fraudReviewSchema = z.object({ id: z.uuid(), clear: z.boolean(), reason: z.string().trim().min(10).max(1000) });
export function blueskyPost(value: string) {
  const u = new URL(value);
  if (u.protocol !== "https:" || u.hostname !== "bsky.app" || u.username || u.password) return null;
  const m = /^\/profile\/([a-zA-Z0-9.:-]+)\/post\/([a-zA-Z0-9]+)$/.exec(u.pathname);
  return m?.[1] && m[2] ? { actor: m[1], key: m[2] } : null;
}
export function publicShareEvidence(text: string, links: string[], token: string, canonical: string) {
  return text.includes(`MW-${token}`) && links.some(link => {
    try { return new URL(link).href === new URL(canonical).href; } catch { return false; }
  });
}
export function trustedMetrics<T extends {metric_eligible?: boolean}>(rows: T[]) { return rows.filter(r => r.metric_eligible !== false); }
export const visitEvidenceSchema = z.enum(["none", "receipt", "business_attestation", "independent_record"]);
export function captureTimestampSignal(value: Date|string|undefined, now: number) {
  if(value===undefined)return "absent";const time=value instanceof Date?value.getTime():Date.parse(value);
  if(!Number.isFinite(time))return "invalid_metadata";return time>now+86400000?"future_metadata_review_only":"unverified_metadata";
}
