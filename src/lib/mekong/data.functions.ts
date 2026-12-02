import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  momentSchema,
  profileSchema,
  commentSchema,
  profilePhotoSchema,
  ownsProfilePath,
} from "./validation";
import { reactionSchema, nextReaction, storedReaction } from "./reactions";
import {profileCountryPatch} from "./profile-country";
import {profileHandlePatch} from "./profile-username";
import { postSelect } from "./post-select";
export { postSelect } from "./post-select";
export const getDiscovery = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Cloud connection unavailable");
  const { viewerDatabase } = await import("./public-db.server");
  const db = await viewerDatabase(url,key);
  const [places, posts, categories, regions] = await Promise.all([
    db
      .from("places")
      .select("*")
      .eq("is_published", true)
      .is("deleted_at", null)
      .order("featured", { ascending: false })
      .order("name")
      .limit(100),
    db
      .from("posts")
      .select(postSelect)
      .eq("status", "published")
      .eq("audience","public")
      .is("forum_country", null)
      .eq("is_flow", false)
      .order("created_at", { ascending: false })
      .limit(30),
    db.from("place_categories").select("*").order("sort_order").order("name").limit(200),
    db.from("geographic_regions").select("*").order("name").limit(500),
  ]);
  if (places.error) throw new Error(places.error.message);
  if (posts.error) throw new Error(posts.error.message);
  if (categories.error || regions.error) throw new Error("Discovery unavailable");
  const { signPlacePhotos } = await import("./place-media.server");
  const photos = await signPlacePhotos(places.data.map((place) => place.cover_path));
  return {
    places: places.data.map((place) => ({
      ...place,
      cover_url: place.cover_path ? (photos[place.cover_path] ?? null) : null,
    })),
    posts: posts.data,
    avatars: await (
      await import("./media.server")
    ).signProfileMedia(
      posts.data.flatMap((p) => [
        { ownerId: p.user_id, path: p.profiles?.avatar_path },
        ...p.comments.map((c) => ({ ownerId: c.user_id, path: c.profiles?.avatar_path })),
      ]),
    ),
    categories: categories.data,
    regions: regions.data,
  };
});
export const createMoment = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => momentSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { evidence, ...values } = data;
    if ((values.media_path && !ownsProfilePath(values.media_path, context.userId)) ||
      Boolean(values.media_path) !== Boolean(values.media_type)) throw new Error("Invalid media attachment");
    if (values.media_path) {
      const media = await context.supabase.storage.from("community-media").createSignedUrl(values.media_path, 300);
      if (media.error) throw new Error("Uploaded media unavailable");
    }
    const result = await context.supabase
      .from("posts")
      .insert({ ...values, user_id: context.userId, status: "pending" })
      .select("id")
      .single();
    if (result.error) throw new Error(result.error.message);
    const { moderateSubmission } = await import("./submission-moderation.server");
    return { id: result.data.id, ...await moderateSubmission(context.supabase, context.userId, "post", result.data.id) };
  });
export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => profileSchema.extend({country_changed:z.boolean().default(false)}).parse(input))
  .handler(async ({ data, context }) => {
    const {country,country_changed,handle,...fields}=data;
    const current = await context.supabase.from("profiles").select("handle,public_handle,pi_username").eq("id",context.userId).single();
    if(current.error)throw new Error("Profile unavailable");
    const handlePatch=profileHandlePatch(current.data,handle);
    const result = await context.supabase.from("profiles").update({...fields,...handlePatch,...profileCountryPatch(country,country_changed)}).eq("id", context.userId);
    if (result.error)
      throw new Error(
        result.error.code === "23505" ? "This @username is already taken" : result.error.message,
      );
    return true;
  });
export const deleteMoment = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.uuid().parse(input))
  .handler(async ({ data, context }) => {
    const { requireAppLockVerification } = await import("./app-lock.server"); await requireAppLockVerification(context, "delete");
    const post = await context.supabase
      .from("posts")
      .select("media_path,attachments")
      .eq("id", data)
      .eq("user_id", context.userId)
      .single();
    if (post.error) throw new Error(post.error.message);
    const { readAttachments } = await import("./feedback-validation");
    const paths = [...new Set([post.data.media_path, ...readAttachments(post.data.attachments).map(a => a.path)].filter((p): p is string => !!p))];
    if (paths.length) {
      const removed = await context.supabase.storage
        .from("community-media")
        .remove(paths);
      if (removed.error) throw new Error(removed.error.message);
    }
    const result = await context.supabase
      .from("posts")
      .delete()
      .eq("id", data)
      .eq("user_id", context.userId);
    if (result.error) throw new Error(result.error.message);
    return true;
  });
export const addComment = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => commentSchema.parse(input))
  .handler(async ({ data, context }) => {
    if (data.parent_id) {
      const parent = await context.supabase
        .from("comments")
        .select("post_id")
        .eq("id", data.parent_id)
        .single();
      if (parent.data?.post_id !== data.post_id)
        throw new Error("Reply must belong to the same moment");
    }
    const result = await context.supabase
      .from("comments")
      .insert({ ...data, user_id: context.userId, status: "pending" }).select("id").single();
    if (result.error) throw new Error(result.error.message);
    const { moderateSubmission } = await import("./submission-moderation.server");
    const moderation = await moderateSubmission(context.supabase, context.userId, "comment", result.data.id);
    const published = moderation.status === "published" ? await context.supabase.from("comments")
      .select("metric_eligible,id,body,user_id,parent_id,created_at,status,comment_reactions(user_id,reaction),profiles!comments_user_id_fkey(username,handle:public_handle,avatar_path)")
      .eq("id",result.data.id).eq("post_id",data.post_id).eq("status","published").maybeSingle() : null;
    return { id: result.data.id, ...moderation, comment: published?.data ?? null };
  });
export const toggleLike = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.object({ post_id: z.uuid(), liked: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("set_reward_like", {
      _post: data.post_id,
      _liked: !data.liked,
    });
    if (result.error) throw new Error(result.error.message);
    return true;
  });
export const setReaction = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.object({ post_id: z.uuid(), current: reactionSchema.nullable(), reaction: reactionSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const step = nextReaction(data.current, data.reaction);
    if (step.action === "change") {
      const r = await context.supabase.from("likes").update(storedReaction(data.reaction)).eq("user_id", context.userId).eq("post_id", data.post_id);
      if (r.error) throw new Error(r.error.message);
      return step;
    }
    // Add/remove go through the existing reward-aware like RPC, so counts and rewards are unchanged.
    const result = await context.supabase.rpc("set_reward_like", { _post: data.post_id, _liked: step.action === "add" });
    if (result.error) throw new Error(result.error.message);
    if (step.action === "add") {
      const r = await context.supabase.from("likes").update(storedReaction(data.reaction)).eq("user_id", context.userId).eq("post_id", data.post_id);
      if (r.error) throw new Error(r.error.message);
    }
    return step;
  });
export const toggleFavorite = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.object({ place_id: z.uuid(), saved: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const result = data.saved
      ? await context.supabase
          .from("favorites")
          .delete()
          .eq("place_id", data.place_id)
          .eq("user_id", context.userId)
      : await context.supabase
          .from("favorites")
          .insert({ place_id: data.place_id, user_id: context.userId });
    if (result.error) throw new Error(result.error.message);
    return true;
  });
export const reportMoment = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) =>
    z.object({ post_id: z.uuid(), comment_id: z.uuid().optional(), reason: z.string().trim().min(3).max(500) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    if (data.comment_id) {
      const comment = await context.supabase.from("comments").select("post_id,status").eq("id", data.comment_id).single();
      if (comment.data?.post_id !== data.post_id || comment.data.status !== "published") throw new Error("Comment unavailable");
    }
    const result = await context.supabase
      .from("reports")
      .insert({ post_id: data.post_id, reason: data.reason, user_id: context.userId, ...(data.comment_id ? { comment_id: data.comment_id } : {}) });
    if (result.error) throw new Error(result.error.message);
    return true;
  });
export const moderateMoment = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) =>
    z.object({ id: z.uuid(), status: z.enum(["published", "hidden"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!role.data) throw new Error("Administrator access required");
    const result = await context.supabase
      .from("posts")
      .update({ status: data.status, moderation_decision: "manual", moderation_reason: data.status === "published" ? "Approved by a community moderator." : "Hidden by a community moderator." })
      .eq("id", data.id);
    if (result.error) throw new Error(result.error.message);
    const appeals = await context.supabase.from("moderation_appeals").update({ resolved: true, resolution: data.status === "published" ? "Approved by a community moderator." : "Hidden by a community moderator." }).eq("post_id", data.id).eq("resolved", false);
    if (appeals.error) throw new Error("Content updated; appeal resolution could not be saved.");
    return true;
  });
export const resolveReport = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.uuid().parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!role.data) throw new Error("Administrator access required");
    const result = await context.supabase.from("reports").update({ resolved: true }).eq("id", data);
    if (result.error) throw new Error(result.error.message);
    return true;
  });
export const updatePlace = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) =>
    z
      .object({
        id: z.uuid(),
        name: z.string().trim().min(1).max(120),
        name_vi: z.string().trim().min(1).max(120),
        address: z.string().trim().max(300),
        description: z.string().trim().max(3000),
        opening_hours: z.string().trim().max(300),
        contact: z.string().trim().max(200),
        featured: z.boolean(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!role.data) throw new Error("Administrator access required");
    const { id, ...values } = data;
    const result = await context.supabase.from("places").update(values).eq("id", id);
    if (result.error) throw new Error(result.error.message);
    return true;
  });

export const setProfilePhoto = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => profilePhotoSchema.parse(input))
  .handler(async ({ data, context }) => {
    if (data.path && !ownsProfilePath(data.path, context.userId))
      throw new Error("Invalid photo");
    const column = data.kind === "avatar" ? "avatar_path" : "cover_path";
    const result = await context.supabase
      .from("profiles")
      .update(column === "avatar_path" ? { avatar_path: data.path } : { cover_path: data.path })
      .eq("id", context.userId);
    if (result.error) throw new Error(result.error.message);
    return true;
  });
export const getProfileExtras = createServerFn({ method: "GET" })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const uid = context.userId;
    const [me, followers, following, saved] = await Promise.all([
      db.from("profiles").select("avatar_path, cover_path").eq("id", uid).single(),
      db
        .from("follows")
        .select("profiles!follows_follower_id_fkey(id, username, handle:public_handle)", { count: "exact" })
        .eq("following_id", uid)
        .limit(200),
      db
        .from("follows")
        .select("profiles!follows_following_id_fkey(id, username, handle:public_handle)", { count: "exact" })
        .eq("follower_id", uid)
        .limit(200),
      db.from("saved_posts").select("post_id").eq("user_id", uid).limit(200),
    ]);
    if (me.error || followers.error || following.error || saved.error)
      throw new Error("Profile unavailable");
    const ids = saved.data.map((s) => s.post_id);
    const savedPosts = ids.length
      ? await db.from("posts").select(postSelect).in("id", ids).eq("status", "published")
      : { data: [], error: null };
    if (savedPosts.error) throw new Error(savedPosts.error.message);
    const { signProfileMedia } = await import("./media.server");
    const urls = await signProfileMedia([{ ownerId: uid, path: me.data.avatar_path }, { ownerId: uid, path: me.data.cover_path }]);
    return {
      avatarUrl: me.data.avatar_path ? (urls[me.data.avatar_path] ?? null) : null,
      coverUrl: me.data.cover_path ? (urls[me.data.cover_path] ?? null) : null,
      followers: followers.data.flatMap((f) => (f.profiles ? [f.profiles] : [])),
      following: following.data.flatMap((f) => (f.profiles ? [f.profiles] : [])),
      followersCount: followers.count ?? 0,
      followingCount: following.count ?? 0,
      savedIds: ids,
      savedPosts: savedPosts.data,
    };
  });
export const toggleFollow = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.object({ user_id: z.uuid(), following: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.user_id === context.userId) throw new Error("You cannot follow yourself");
    const q = data.following
      ? context.supabase
          .from("follows")
          .delete()
          .eq("follower_id", context.userId)
          .eq("following_id", data.user_id)
      : context.supabase
          .from("follows")
          .insert({ follower_id: context.userId, following_id: data.user_id });
    const result = await q;
    if (result.error) throw new Error(result.error.message);
    return true;
  });
export const toggleSavedPost = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.object({ post_id: z.uuid(), saved: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const q = data.saved
      ? context.supabase
          .from("saved_posts")
          .delete()
          .eq("user_id", context.userId)
          .eq("post_id", data.post_id)
      : context.supabase.from("saved_posts").insert({ user_id: context.userId, post_id: data.post_id });
    const result = await q;
    if (result.error) throw new Error(result.error.message);
    return true;
  });
