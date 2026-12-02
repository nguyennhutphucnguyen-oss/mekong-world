import { z } from "zod";
import { audienceSchema } from "./content-privacy";
import { countrySchema } from "./global-places";
/** Client-safe rules for "Chia sẻ" posts; the database guard enforces the same limits. */
export const MAX_PINS = 3;
export const FEELINGS = ["😊 vui vẻ", "🥰 hạnh phúc", "😎 thư giãn", "🤩 hào hứng", "🙏 biết ơn", "😢 buồn", "😴 mệt", "🤔 suy tư"] as const;
export const pollSchema = z.object({
  options: z.array(z.string().trim().min(1).max(80)).min(2).max(4),
  ends_at: z.iso.datetime({ offset: true }).nullable().default(null),
});
export const shareMediaSchema = z.object({ path: z.string().min(1).max(300), type: z.enum(["image", "video"]), caption: z.string().trim().max(300).default("") });
export const sharePostSchema = z.object({
  id: z.uuid().nullable().default(null), revision: z.number().int().min(0).default(0),
  body: z.string().trim().max(3000).default(""), language: z.enum(["en", "vi"]),
  feeling: z.string().trim().max(40).default(""),
  link_url: z.string().trim().max(500).regex(/^https?:\/\/[^\s]+$/i, "Use a full http(s) link").nullable().default(null),
  reshare_of: z.uuid().nullable().default(null),
  poll: pollSchema.nullable().default(null),
  media: z.array(shareMediaSchema).max(8).default([]),
  audience: audienceSchema.default("public"),
  country: countrySchema.nullable().default(null), locality: z.string().trim().max(120).default(""),
  visibility: z.enum(["public", "hidden"]).default("hidden"), place_id: z.uuid().nullable().default(null),
}).refine(p => p.body.length > 0 || p.media.length > 0 || !!p.link_url || !!p.reshare_of || !!p.poll, "Add something to share")
  .refine(p => !p.poll || !p.poll.ends_at || Date.parse(p.poll.ends_at) > Date.now(), "Poll end time must be in the future")
  .refine(p => p.visibility !== "hidden" || (!p.country && !p.locality && !p.place_id), "Hidden location must not contain location details").refine(p => !!p.id || p.audience !== "followers", "Choose public or private for a new post");
export function hasUnsavedShareDraft(value: { body: string; feeling: string; link: string; files: number; media: number; options: string[]; audience: string; location: boolean }) {
  return !!(value.body.trim() || value.feeling || value.link.trim() || value.files || value.media || value.options.some(o => o.trim()) || value.audience !== "public" || value.location);
}
export type SharePostInput = z.input<typeof sharePostSchema>;
export const feedModeSchema = z.enum(["latest", "for_you", "following"]);
export type PollResults = { voted: boolean; mine?: number | null; ended: boolean; counts: number[] | null; total: number | null } | null;
export function readPoll(value: unknown): { options: string[]; ends_at: string | null } | null {
  const r = pollSchema.safeParse(value); return r.success ? r.data : null;
}
/** First URL in free text, used to suggest a link card. */
export function firstUrl(text: string) { return text.match(/https?:\/\/[^\s<>"]+/i)?.[0]?.replace(/[),.!?]+$/, "") ?? null; }
export function linkHost(url: string) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } }
export function canPinMore(current: number) { return current < MAX_PINS; }
export { chatMessageSchema } from "./world-chat";
