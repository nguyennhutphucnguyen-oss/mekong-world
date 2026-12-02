import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { feedModeSchema, sharePostSchema } from "./share";
import { FORUM_FILE_TYPES } from "./forum-validation";
import { ownsProfilePath } from "./validation";
import { postSelect } from "./post-select";
import { NEWS_PAGE_SIZE } from "./home-news";
const env = () => { const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"]; if (!url || !key) throw new Error("Community unavailable"); return { url, key }; };
async function withAvatars<T extends { user_id: string; profiles: { avatar_path: string | null } | null; comments: { user_id: string; profiles: { avatar_path: string | null } | null }[] }>(posts: T[]) {
  const { signProfileMedia } = await import("./media.server");
  return signProfileMedia(posts.flatMap(p => [{ ownerId: p.user_id, path: p.profiles?.avatar_path }, ...p.comments.map(c => ({ ownerId: c.user_id, path: c.profiles?.avatar_path }))]));
}
/** One composer for Home, Profile and Create: rows live in posts with is_share and pass the shared moderation pipeline. */
export const saveSharePost = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => sharePostSchema.parse(i)).handler(async ({ data, context }) => {
  if (data.place_id) {
    const place = await context.supabase.from("places").select("country_code,is_demo,is_published,deleted_at").eq("id", data.place_id).single();
    if (place.error || place.data.is_demo || !place.data.is_published || place.data.deleted_at || place.data.country_code !== data.country) throw new Error("Confirm a genuine place in the selected country");
  }
  for (const item of data.media) {
    if (!ownsProfilePath(item.path, context.userId)) throw new Error("Use your own media");
    const r = await context.supabase.storage.from("community-media").download(item.path);
    const spec = r.data ? FORUM_FILE_TYPES[r.data.type] : undefined;
    if (r.error || !r.data || !spec || spec.type !== item.type || r.data.size > 20 * 1024 * 1024) throw new Error("Use JPEG, PNG, WebP, MP4 or WebM up to 20 MB each");
  }
  if (data.reshare_of) { const o = await context.supabase.from("posts").select("id,sharing_policy").eq("id", data.reshare_of).eq("status", "published").maybeSingle(); if (o.error || !o.data || o.data.sharing_policy === "nobody") throw new Error("The original post cannot be shared"); }
  const first = data.media[0];
  const values = { is_share: true, body: data.body, language: data.language, feeling: data.feeling, ...(!data.id?{link_url:null}:{}), reshare_of: data.reshare_of, poll: data.poll, attachments: data.media, media_path: first?.path ?? null, media_type: first?.type ?? null, audience: data.audience, gallery_country: data.country, place_id: data.place_id, location_visibility: data.visibility, photo_provenance: { source: "original", rights_confirmed: true, locality: data.locality }, status: "pending", moderation_decision: "unchecked", moderation_reason: "", reward_eligible: false, is_draft: false };
  const r = data.id
    ? await context.supabase.from("posts").update(values).eq("id", data.id).eq("user_id", context.userId).eq("is_share", true).eq("revision", data.revision).select("id,revision").single()
    : await context.supabase.from("posts").insert({ ...values, user_id: context.userId }).select("id,revision").single();
  if (r.error) throw new Error(data.id ? "Post changed or unavailable; reload before editing" : "Unable to share right now");
  // New rows take the member's default audience from a database trigger; apply the audience chosen in the composer.
  const aud = await context.supabase.from("posts").update({ audience: data.audience }).eq("id", r.data.id).eq("user_id", context.userId).eq("status", "pending").select("id,revision").single();
  if (aud.error) throw new Error("Audience could not be saved; retry your post");
  const { moderateSubmission } = await import("./submission-moderation.server");
  return { ...aud.data, ...await moderateSubmission(context.supabase, context.userId, "post", r.data.id) };
});
export const getEditableSharePost = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator(i => z.uuid().parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from("posts").select("id,revision,body,language,feeling,link_url,reshare_of,poll,attachments,audience,gallery_country,place_id,location_visibility,photo_provenance").eq("id", data).eq("user_id", context.userId).eq("is_share", true).single();
  if (r.error) throw new Error("Your post is unavailable"); return r.data;
});
/** Privacy is enforced by RLS on the viewer's own session. */
export const getCommunityFeed = createServerFn({ method: "GET" }).inputValidator(i => z.object({ mode: feedModeSchema, page: z.number().int().min(0).max(1000), before: z.iso.datetime({ offset: true }).nullable().default(null), limit: z.number().int().min(1).max(NEWS_PAGE_SIZE).default(NEWS_PAGE_SIZE) }).parse(i)).handler(async ({ data }) => {
  setResponseHeader("Cache-Control", "private, no-store");
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Community unavailable");
  const { viewerDatabase } = await import("./public-db.server"); const db = await viewerDatabase(url, key);
  const snapshot = data.before ?? new Date().toISOString();
  const ids = await db.rpc("community_feed_page", { _mode: data.mode, _offset: data.page * data.limit, _limit: data.limit, _before: snapshot });
  if (ids.error) throw new Error("Community feed unavailable");
  const list = ids.data.map(r => r.post_id); if (!list.length) return { posts: [], avatars: {}, more: false, snapshot };
  const r = await db.from("posts").select(postSelect).in("id", list).eq("status", "published").eq("is_draft", false).eq("media_visibility", "public").in("audience", data.mode === "following" ? ["public", "followers"] : ["public"]);
  if (r.error) throw new Error("Community feed unavailable");
  const order = new Map(list.map((id, i) => [id, i]));
  const posts = r.data.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return { posts, avatars: await withAvatars(posts), more: list.length === data.limit, snapshot };
});
export const getCommunityFeedUpdates = createServerFn({ method: "GET" }).inputValidator(i => z.object({ mode: feedModeSchema, since: z.iso.datetime({ offset: true }) }).parse(i)).handler(async ({ data }) => {
  setResponseHeader("Cache-Control", "private, no-store");
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Community unavailable");
  const { viewerDatabase } = await import("./public-db.server"); const db = await viewerDatabase(url, key);
  const result = await db.rpc("community_feed_updates", { _mode: data.mode, _since: data.since });
  if (result.error) throw new Error("Community updates unavailable");
  return result.data;
});
export const getMemberShares = createServerFn({ method: "GET" }).inputValidator(i => z.object({ user: z.uuid(), page: z.number().int().min(0).max(1000) }).parse(i)).handler(async ({ data }) => {
  setResponseHeader("Cache-Control", "private, no-store");
  const { url, key } = env(); const { viewerDatabase } = await import("./public-db.server"); const db = await viewerDatabase(url, key);
  const [r, pins] = await Promise.all([db.from("posts").select(postSelect).eq("user_id", data.user).eq("is_share", true).order("created_at", { ascending: false }).range(data.page * 10, data.page * 10 + 9), db.from("post_pins").select("post_id,created_at").eq("user_id", data.user).order("created_at", { ascending: false })]);
  if (r.error || pins.error) throw new Error("Shared posts unavailable");
  const pinned = pins.data.map(p => p.post_id);
  let posts = r.data;
  if (data.page === 0 && pinned.length) {
    const missing = pinned.filter(id => !posts.some(p => p.id === id));
    if (missing.length) { const extra = await db.from("posts").select(postSelect).in("id", missing); if (!extra.error) posts = [...extra.data, ...posts]; }
    posts = [...pinned.map(id => posts.find(p => p.id === id)).filter((p): p is (typeof posts)[number] => !!p), ...posts.filter(p => !pinned.includes(p.id))];
  } else posts = posts.filter(p => !pinned.includes(p.id));
  return { posts, pinned, avatars: await withAvatars(posts), more: r.data.length === 10 };
});
export const getSharedOriginal = createServerFn({ method: "GET" }).inputValidator(i => z.uuid().parse(i)).handler(async ({ data }) => {
  setResponseHeader("Cache-Control", "private, no-store");
  const { url, key } = env(); const { viewerDatabase } = await import("./public-db.server"); const db = await viewerDatabase(url, key);
  const r = await db.from("posts").select("id,body,created_at,media_path,media_type,user_id,link_url,profiles!posts_user_id_fkey(username,handle:public_handle,avatar_path)").eq("id", data).eq("status", "published").eq("is_draft", false).maybeSingle();
  if (r.error || !r.data) return null;
  return r.data;
});
export const togglePin = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ post_id: z.uuid(), pinned: z.boolean() }).parse(i)).handler(async ({ data, context }) => {
  const r = data.pinned ? await context.supabase.from("post_pins").delete().eq("post_id", data.post_id).eq("user_id", context.userId) : await context.supabase.from("post_pins").insert({ post_id: data.post_id, user_id: context.userId });
  if (r.error) throw new Error(/at most 3/.test(r.error.message) ? "Bạn chỉ ghim tối đa 3 bài" : "Could not update pin");
  return true;
});
export const getPollResults = createServerFn({ method: "GET" }).inputValidator(i => z.uuid().parse(i)).handler(async ({ data }) => {
  setResponseHeader("Cache-Control", "private, no-store");
  const { url, key } = env(); const { viewerDatabase } = await import("./public-db.server"); const db = await viewerDatabase(url, key);
  const r = await db.rpc("poll_results", { _post: data }); if (r.error) throw new Error("Poll unavailable");
  return r.data as { voted: boolean; mine?: number | null; ended: boolean; counts: number[] | null; total: number | null } | null;
});
export const votePoll = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ post_id: z.uuid(), option: z.number().int().min(0).max(3) }).parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.rpc("vote_poll", { _post: data.post_id, _option: data.option });
  if (r.error) throw new Error(/ended/.test(r.error.message) ? "Bình chọn đã kết thúc" : "Không bình chọn được");
  return r.data;
});
