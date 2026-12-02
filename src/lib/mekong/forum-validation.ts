import { noExternalLinks, EXTERNAL_LINK_MESSAGE } from "./external-links";
import { audienceSchema } from "./content-privacy";
import { z } from "zod";
import { COUNTRY_CODES } from "./countries";
import { provenanceSchema } from "./gallery-validation";
export const countryCodeSchema = z.string().transform(s => s.toUpperCase()).refine(s => COUNTRY_CODES.includes(s), "Choose an ISO country or territory");
export const FORUM_FILE_TYPES: Record<string, { extension: string; type: "image" | "video" }> = {
  "image/jpeg": { extension: "jpg", type: "image" }, "image/png": { extension: "png", type: "image" }, "image/webp": { extension: "webp", type: "image" },
  "video/mp4": { extension: "mp4", type: "video" }, "video/webm": { extension: "webm", type: "video" },
};
export const forumSchema = z.object({
  id: z.uuid().nullable(), revision: z.number().int().min(0), country: countryCodeSchema,
  body: z.string().trim().max(3000).refine(noExternalLinks,EXTERNAL_LINK_MESSAGE), language: z.enum(["en", "vi"]), audience: audienceSchema.optional(), provenance: provenanceSchema,
  media: z.array(z.object({ path: z.string().min(1).max(300), type: z.enum(["image", "video"]), caption: z.string().trim().max(300).refine(noExternalLinks,EXTERNAL_LINK_MESSAGE) })).max(8),
}).refine(p => p.body.length > 0 || p.media.length > 0, "Add a story, photo or video").refine(p => !!p.id || p.audience !== "followers", "Choose public or private for a new post");
export function forumMediaPublishable(media: { type: string }[], checked: boolean) { return !media.some(m => m.type === "video") && (media.length === 0 || checked); }
export function forumFlowReference(post: { id: string; forum_country: string | null; status: string; forum_media_checked: boolean; attachments: unknown }) {
  return post.forum_country && post.status === "published" && post.forum_media_checked ? { postId: post.id, country: post.forum_country, attachments: post.attachments } : null;
}