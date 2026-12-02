import { noExternalLinks, EXTERNAL_LINK_MESSAGE } from "./external-links";
import { audienceSchema } from "./content-privacy";
import { z } from "zod";
import { countrySchema } from "./global-places";
import { provenanceSchema } from "./gallery-validation";
export const simpleMomentSchema = z.object({
  id: z.uuid().nullable(), revision: z.number().int().min(0), path: z.string().min(1).max(300), type: z.enum(["image", "video"]), body: z.string().trim().max(300).refine(noExternalLinks,EXTERNAL_LINK_MESSAGE).default(""), language: z.enum(["en", "vi"]),
  country: countrySchema.nullable().default(null), locality: z.string().trim().max(120).default(""),
  audience: audienceSchema.optional(),
  visibility: z.enum(["public", "hidden"]).default("public"), is_draft: z.boolean().default(false),
  sensitive: z.boolean().default(false), provenance: provenanceSchema, repost_of: z.uuid().nullable().default(null),
  location: z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), source: z.enum(["photo_metadata", "capture_gps"]), consent: z.literal(true), captured_at: z.iso.datetime({ offset: true }).nullable().default(null) }).nullable().default(null),
  place_id: z.uuid().nullable().default(null), allow_flow: z.boolean().default(false), allow_cover: z.boolean().default(false),
}).superRefine((p, ctx) => {
  if (!p.id && p.audience === "followers") ctx.addIssue({ code: "custom", message: "Choose public or private for a new post" });
  if (p.visibility === "hidden" && (p.location || p.country || p.locality || p.place_id)) ctx.addIssue({ code: "custom", message: "Hidden location must not contain location details" });
  if (p.sensitive && p.visibility !== "hidden") ctx.addIssue({ code: "custom", message: "Hide sensitive locations" });
  if (p.sensitive && !p.is_draft) ctx.addIssue({ code: "custom", message: "Sensitive moments remain private" });
  if (p.location?.source === "capture_gps" && !captureLocationAllowed(p.location.captured_at, Date.now())) ctx.addIssue({ code: "custom", message: "Current GPS only belongs to a new in-app capture" });
});
export function captureLocationAllowed(capturedAt: string | null, now: number) { const time = capturedAt ? Date.parse(capturedAt) : NaN; return Number.isFinite(time) && time <= now + 30000 && time >= now - 5 * 60000; }
export function locationPromptNeeded(resolved: boolean, prompted: boolean) { return !resolved && !prompted; }
export function publicMomentLocation(input: z.infer<typeof simpleMomentSchema>) { return input.visibility === "public" ? { country: input.country, locality: input.locality } : { country: null, locality: "" }; }
export function momentDestination(type: "image" | "video") { return type === "image" ? "beauty" : "flow"; }
export type SimpleMomentInput = z.infer<typeof simpleMomentSchema>;