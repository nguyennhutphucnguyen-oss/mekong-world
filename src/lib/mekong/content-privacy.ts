import { z } from "zod";
export const audienceSchema = z.enum(["public", "followers", "only_me"]);
export const privacySchema = z.object({ audience: audienceSchema, comments_policy: z.enum(["everyone","followers","off"]), sharing_policy: z.enum(["everyone","followers","nobody"]), tagging_policy: z.enum(["everyone","followers","nobody"]), discoverable: z.boolean() }).strict();
export type ContentPrivacy = z.infer<typeof privacySchema>;
export const DEFAULT_CONTENT_PRIVACY: ContentPrivacy = { audience: "public", comments_policy: "everyone", sharing_policy: "everyone", tagging_policy: "everyone", discoverable: true };
export const AUDIENCE_LABELS = { public: ["Công khai","Public"], followers: ["Người theo dõi","Followers"], only_me: ["Chỉ mình tôi","Only me"] } as const;
export function audienceAllows(audience: ContentPrivacy["audience"], owner: boolean, follower: boolean, blocked = false) { return owner || (!blocked && (audience === "public" || (audience === "followers" && follower))); }
export function capabilityAllows(policy: string, follower: boolean, blocked = false) { return !blocked && (policy === "everyone" || (policy === "followers" && follower)); }
export function personalRewardAllowed(piLinked: boolean, business: boolean, founder: boolean) { return piLinked && !business && !founder; }
