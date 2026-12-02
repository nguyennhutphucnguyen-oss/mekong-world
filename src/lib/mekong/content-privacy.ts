import { z } from "zod";
export const audienceSchema = z.enum(["public", "followers", "only_me"]);
export const privacySchema = z.object({ audience: audienceSchema, comments_policy: z.enum(["everyone","followers","off"]), sharing_policy: z.enum(["everyone","followers","nobody"]), tagging_policy: z.enum(["everyone","followers","nobody"]) }).strict();
export type ContentPrivacy = z.infer<typeof privacySchema>;
export const DEFAULT_CONTENT_PRIVACY: ContentPrivacy = { audience: "public", comments_policy: "everyone", sharing_policy: "everyone", tagging_policy: "everyone" };
export const AUDIENCE_LABELS = { public: ["Công khai","Public"], followers: ["Người theo dõi","Followers"], only_me: ["Chỉ mình tôi","Only me"] } as const;
export function postReuseDefaults(audience: ContentPrivacy["audience"]) { return { allowDownload: audience === "public", sharingPolicy: audience === "public" ? "everyone" : "nobody" }; }
export function audienceAllows(audience: ContentPrivacy["audience"], owner: boolean, follower: boolean, blocked = false) { return owner || (!blocked && (audience === "public" || (audience === "followers" && follower))); }
export function capabilityAllows(policy: string, follower: boolean, blocked = false) { return !blocked && (policy === "everyone" || (policy === "followers" && follower)); }
/** Verified Pi links determine eligibility (business included); the Founder never earns. */
export function personalRewardAllowed(piLinked: boolean, _business: boolean, founder: boolean) { return piLinked && !founder; }

/** Feed visibility is audience-only; owner access does not put private media in a feed. */
export function feedAudienceAllows(audience: ContentPrivacy["audience"], surface: "flow" | "explore", follower: boolean, blocked = false) { return !blocked && (audience === "public" || (surface === "flow" && audience === "followers" && follower)); }
