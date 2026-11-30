import { z } from "zod";
import { momentSchema } from "./validation";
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
export const feedbackSchema = momentSchema.extend(feedbackFields.shape).extend({
  evidence: z.boolean(), id: z.uuid().nullable(), revision: z.number().int().min(0), is_draft: z.boolean(),
}).refine((p) => (p.latitude === null) === (p.longitude === null), "Both GPS coordinates required")
.refine((p) => p.latitude === null || p.gps_consent, "Consent is required to share GPS")
.refine((p) => p.is_draft || p.evidence, "Confirm that this is your firsthand experience and original media")
.refine((p) => p.is_draft || (p.rating !== null && p.visit_date !== null && p.attachments.length > 0), "A firsthand review needs a rating, visit date and your original media")
.refine((p) => !p.visit_date || (Number.isFinite(Date.parse(p.visit_date)) && p.visit_date <= new Date().toISOString().slice(0,10)), "Use a valid past visit date");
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
