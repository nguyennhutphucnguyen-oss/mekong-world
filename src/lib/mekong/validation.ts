import { noExternalLinks, EXTERNAL_LINK_MESSAGE } from "./external-links";
import { countryFromProfile } from "./countries";
import { z } from "zod";
import { postingRewardAllowed } from "./gallery-validation";
export const momentSchema = z.object({
  body: z.string().trim().min(10).max(3000).refine(noExternalLinks,EXTERNAL_LINK_MESSAGE),
  business_name: z.string().trim().max(120),
  food_name: z.string().trim().max(120),
  address: z.string().trim().max(300),
  rating: z.number().int().min(1).max(5).nullable(),
  price_vnd: z.number().int().min(0).max(2147483647).nullable(),
  visit_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  media_path: z.string().max(300).nullable(),
  media_type: z.enum(["image", "video"]).nullable(),
  place_id: z.uuid().nullable(),
  language: z.enum(["en", "vi"]),
  evidence: z.literal(true),
});
export const profileSchema = z.object({
  username: z.string().trim().min(1).max(60),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-zA-Z0-9_.]{3,30}$/, "Username: 3–30 letters, numbers, _ or .").optional(),
  is_private: z.boolean(),
  country: z.string().trim().min(1).max(100).transform((value,ctx) => { const code=countryFromProfile(value); if (!code) {ctx.addIssue({code:"custom",message:"Choose a valid country"}); return z.NEVER;} return code; }),
  bio: z.string().trim().max(500),
  language: z.enum(["en", "vi"]),
});
export const commentSchema = z.object({
  post_id: z.uuid(),
  body: z.string().trim().min(1).max(1000).refine(noExternalLinks,EXTERNAL_LINK_MESSAGE),
  parent_id: z.uuid().nullable(),
});
export const CONTRIBUTION_POINTS = 10;
export function passportSummary(posts: { status: string; place_id: string | null; reward_eligible: boolean; is_gallery?: boolean; forum_country?: string | null; photo_provenance?: unknown }[]) {
  const published = posts.filter((p) => p.status === "published" && p.reward_eligible && postingRewardAllowed(p));
  return {
    points: published.length * CONTRIBUTION_POINTS,
    stamps: new Set(published.map((p) => p.place_id).filter(Boolean)).size,
  };
}
export const FEATURES = {
  payments: false,
  advertising: false,
  vouchers: false,
  piAuthentication: false,
} as const;

export const profilePhotoSchema = z.object({
  kind: z.enum(["avatar", "cover"]),
  path: z.string().max(300).nullable(),
});
export function ownsProfilePath(path: string, userId: string) {
  return path.startsWith(`${userId}/`) && !path.includes("..");
}
export const PASSPORT_RANKS = [
  { id: "explorer", min: 0, en: "Explorer", vi: "Nhà khám phá" },
  { id: "navigator", min: 50, en: "River Navigator", vi: "Nhà Thám Hiểm Chuyên Nghiệp" },
  { id: "ambassador", min: 150, en: "Mekong Ambassador", vi: "Đại sứ Mekong" },
  { id: "legend", min: 300, en: "Delta Legend", vi: "Huyền thoại châu thổ" },
] as const;
export function passportRank(points: number) {
  return [...PASSPORT_RANKS].reverse().find((r) => points >= r.min) ?? PASSPORT_RANKS[0];
}
