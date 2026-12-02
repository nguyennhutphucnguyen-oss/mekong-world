import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { countryCodeSchema, forumSchema, FORUM_FILE_TYPES } from "./forum-validation";
import { localityLookupSchema } from "./gallery-validation";
import { ownsProfilePath } from "./validation";
import { postSelect } from "./data.functions";
export const getCountryPhotoCounts = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Country counts unavailable");
  const { publicDatabase } = await import("./public-db.server");
  const result = await publicDatabase(url, key).rpc("public_country_photo_counts");
  if (result.error) throw new Error("Country counts unavailable"); return result.data;
});
export const getCountryForum = createServerFn({ method: "GET" })
  .inputValidator(input => z.object({ country: countryCodeSchema, page: z.number().int().min(0).max(100000), post: z.uuid().optional() }).parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("World Forum unavailable");
    const { viewerDatabase } = await import("./public-db.server");
    const db = await viewerDatabase(url, key);
    const references = await db.rpc("public_world_forum_posts", { _country: data.country, _page: data.page, ...(data.post ? { _post: data.post } : {}) });
    if (references.error) throw new Error("Country photos unavailable");
    const ids = references.data.map(r => r.post_id);
    const r = await db.from("posts").select(postSelect).eq("status", "published").eq("audience","public").eq("is_draft", false).eq("metric_eligible",true).in("id",ids.length?ids:["00000000-0000-0000-0000-000000000000"]).order("created_at", { ascending: false }).order("id").limit(24);
    if (r.error) throw new Error("World Forum unavailable");
    const { signProfileMedia } = await import("./media.server");
    return { country: data.country, posts: r.data, total: Number(references.data[0]?.total ?? 0), avatars: await signProfileMedia(r.data.flatMap(p => [{ownerId:p.user_id,path:p.profiles?.avatar_path}, ...p.comments.map(c => ({ownerId:c.user_id,path:c.profiles?.avatar_path}))])) };
  });
export const getEditableForumPost = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
  .inputValidator(input => z.uuid().parse(input)).handler(async ({ data, context }) => {
    const r = await context.supabase.from("posts").select("*").eq("id", data).eq("user_id", context.userId).not("forum_country", "is", null).single();
    if (r.error) throw new Error("Your forum post is unavailable");
    return r.data;
  });
export const saveForumPost = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(input => forumSchema.parse(input)).handler(async ({ data, context }) => {
    const fingerprints = [];
    for (const item of data.media) {
      if (!ownsProfilePath(item.path, context.userId)) throw new Error("Invalid media owner");
      const r = await context.supabase.storage.from("community-media").download(item.path);
      const spec = r.data ? FORUM_FILE_TYPES[r.data.type] : undefined;
      if (r.error || !r.data || !spec || spec.type !== item.type || r.data.size > 20 * 1024 * 1024) throw new Error("Use JPEG, PNG, WebP, MP4 or WebM up to 20 MB each");
      const hash = await crypto.subtle.digest("SHA-256", await r.data.arrayBuffer());
      fingerprints.push({ path: item.path, sha256: Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join(""), duplicate_detection: "unchecked", synthetic_detection: "unchecked" });
    }
    const first = data.media[0];
    const values = { forum_country: data.country, body: data.body, language: data.language, photo_provenance: { ...data.provenance, fingerprints }, attachments: data.media,
      media_path: first?.path ?? null, media_type: first?.type ?? null, status: "pending", moderation_decision: "unchecked", moderation_reason: "", reward_eligible: false, forum_media_checked: false, is_draft: false };
    const r = data.id
      ? await context.supabase.from("posts").update(values).eq("id", data.id).eq("user_id", context.userId).not("forum_country", "is", null).eq("revision", data.revision).select("id,revision,audience").single()
      : await context.supabase.from("posts").insert({ ...values, user_id: context.userId }).select("id,revision,audience").single();
    if (r.error) throw new Error(data.id ? "Post changed or unavailable; reload before editing" : "Unable to save forum post");
    if (!data.id || (data.audience !== undefined && data.audience !== r.data.audience)) {
      const choice = data.audience ?? "public";
      const privacy = await context.supabase.rpc("set_my_media_controls", { _post: r.data.id, _visibility: choice === "only_me" ? "private" : choice, _download: choice === "public" });
      if (privacy.error) throw new Error("Post privacy could not be saved");
    }
    const { moderateSubmission } = await import("./submission-moderation.server");
    return { ...r.data, ...await moderateSubmission(context.supabase, context.userId, "post", r.data.id) };
  });
export const detectForumCountry = createServerFn({ method: "GET" })
  .inputValidator(input => localityLookupSchema.parse(input)).handler(async ({ data }) => {
    const {lookupLocation}=await import("./global-location.server");
    const location=await lookupLocation(data);return location?.country??null;
  });
