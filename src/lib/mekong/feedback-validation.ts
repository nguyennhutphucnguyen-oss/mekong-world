import { noExternalLinks, EXTERNAL_LINK_MESSAGE } from "./external-links";
import { audienceSchema } from "./content-privacy";
import { z } from "zod";
import { FIAT_CODES, validMapsUrl } from "./place-validation";
export const reviewItemSchema = z.object({
  kind: z.enum(["food", "product", "service"]),
  name: z.string().trim().min(1).max(120),
  amount: z.number().finite().min(0).max(999999999999),
  currency: z.string().refine((s) => FIAT_CODES.includes(s), "Use an ISO fiat currency"),
});
export const attachmentSchema = z.object({
  path: z.string().min(1).max(300), type: z.enum(["image", "video"]),
  caption: z.string().trim().max(300),
});
export const feedbackFields = z.object({
  review_items: z.array(reviewItemSchema).max(30),
  attachments: z.array(attachmentSchema).max(8),
  gps_consent: z.boolean(),
  google_maps_url: z.string().max(500).refine(validMapsUrl, "Use a secure Google Maps link"),
  suggested_place: z.string().trim().max(120),
});
export const feedbackSchema = z.object({
  id: z.uuid().nullable(), revision: z.number().int().min(0), is_draft: z.boolean(),
  place_id: z.uuid().nullable(), rating: z.number().int().min(1).max(5).nullable(),
  body: z.string().trim().max(3000).refine(noExternalLinks,EXTERNAL_LINK_MESSAGE), attachments: z.array(attachmentSchema).max(8).refine(rows=>rows.every(row=>noExternalLinks(row.caption)),EXTERNAL_LINK_MESSAGE),
  language: z.enum(["en", "vi"]), audience: audienceSchema.optional(),
}).refine(p => p.is_draft || (p.place_id !== null && p.rating !== null), "Select a place and 1–5 stars").refine(p => !!p.id || p.audience !== "followers", "Choose public or private for a new post");
// Legacy fields are deliberately absent: editing the compact form must not erase them.
export function feedbackWriteValues(data: FeedbackInput) {
  const first = data.attachments[0];
  return { body: data.body, place_id: data.place_id, rating: data.rating,
    attachments: data.attachments, language: data.language, is_draft: data.is_draft,
    is_feedback: true, status: "pending" as const, moderation_decision: "unchecked" as const,
    moderation_reason: "", reward_eligible: false,
    media_path: first?.path ?? null, media_type: first?.type ?? null };
}
export function contradictsFeedbackExperience(body: string) {
  return /\b(?:i have not visited|i haven['’]t visited|i never visited|i did not visit|i have never been|not a genuine review)\b/i.test(body)
    || /(?:tôi chưa (?:đến|tới|trải nghiệm)|tôi không (?:đến|tới|trải nghiệm)|không phải đánh giá thật)/iu.test(body);
}
export function currencyTotals(items: z.infer<typeof reviewItemSchema>[]) {
  const sums: Record<string, number> = {};
  for (const i of items) sums[i.currency] = Math.round(((sums[i.currency] ?? 0) + i.amount) * 10000) / 10000;
  return sums;
}
export function readItems(value: unknown) {
  const result = z.array(reviewItemSchema).safeParse(value);
  return result.success ? result.data : [];
}
export function readAttachments(value: unknown) {
  const result = z.array(attachmentSchema).safeParse(value);
  return result.success ? result.data : [];
}
export const PAYMENT_METHODS = ["cash", "bank_transfer", "vietqr", "visa", "mastercard", "jcb", "unionpay", "apple_pay", "google_pay", "momo", "zalopay", "shopeepay", "other_wallet"] as const;
export const paymentSchema = z.object({ place_id: z.uuid(), methods: z.array(z.enum(PAYMENT_METHODS)).max(13), note: z.string().trim().max(500) });
export type FeedbackInput = z.infer<typeof feedbackSchema>;
