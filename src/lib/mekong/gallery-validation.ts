import { noExternalLinks, EXTERNAL_LINK_MESSAGE } from "./external-links";
import { audienceSchema } from "./content-privacy";
import { z } from "zod";
export const provenanceSchema = z.object({
  source: z.enum(["original", "external"]),
  rights_confirmed: z.literal(true),
  credit: z.string().trim().max(200),
  source_url: z.string().max(500),
  license: z.string().trim().max(300),
  province: z.string().trim().max(100),
  locality: z.string().trim().max(120),
}).refine(p => p.source === "original" || (p.credit.length > 0 && p.license.length > 0 && secureSource(p.source_url)), "Sourced photos need author credit, a secure source link and a license or permission");
function secureSource(value: string) {
  try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password; } catch { return false; }
}
export const gallerySchema = z.object({
  id: z.uuid().nullable(), revision: z.number().int().min(0),
  body: z.string().trim().max(300).refine(noExternalLinks,EXTERNAL_LINK_MESSAGE), path: z.string().min(1).max(300),
  provenance: provenanceSchema, language: z.enum(["en", "vi"]), audience: audienceSchema.optional(),
  latitude: z.number().min(-90).max(90).nullable(), longitude: z.number().min(-180).max(180).nullable(),
  gps_consent: z.boolean(),
}).refine(p => (p.latitude === null) === (p.longitude === null), "Both coordinates required")
  .refine(p => p.latitude === null || p.gps_consent, "Consent required for public GPS").refine(p => !!p.id || p.audience !== "followers", "Choose public or private for a new post");
export function readProvenance(value: unknown) {
  const p = provenanceSchema.safeParse(value); return p.success ? p.data : null;
}
export function postingRewardAllowed(post: { is_gallery?: boolean; forum_country?: string | null; photo_provenance?: unknown }) {
  return (!post.is_gallery && !post.forum_country) || readProvenance(post.photo_provenance)?.source === "original";
}
export const PHOTO_FILE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export type GalleryInput = z.infer<typeof gallerySchema>;
export const localityLookupSchema = z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), consent: z.literal(true), language: z.enum(["en", "vi"]) });
// Task 12 hand-off only: there is no trip persistence or new navigation category.
export function galleryTripContext(photo: { id: string; place_id: string | null; latitude: number | null; longitude: number | null; photo_provenance: unknown }) {
  const p = readProvenance(photo.photo_provenance);
  return { photoId: photo.id, placeId: photo.place_id, province: p?.province ?? "", locality: p?.locality ?? "", latitude: photo.latitude, longitude: photo.longitude };
}