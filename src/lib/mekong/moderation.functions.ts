import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount, requireAdministrator } from "./account-middleware";
import { postingRewardAllowed } from "./gallery-validation";

export const appealModeration = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => z.object({ kind: z.enum(["post", "comment"]), id: z.uuid(), reason: z.string().trim().min(3).max(1000) }).parse(input))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("moderation_appeals").insert({
      user_id: context.userId, reason: data.reason,
      ...(data.kind === "post" ? { post_id: data.id } : { comment_id: data.id }),
    });
    if (result.error) throw new Error(result.error.code === "23505" ? "An appeal has already been submitted for this content." : "Unable to submit appeal.");
    return true;
  });

export const getMyModeration = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    const [comments, appeals] = await Promise.all([
      context.supabase.from("comments").select("*").eq("user_id", context.userId).neq("status", "published").order("created_at", { ascending: false }).limit(50),
      context.supabase.from("moderation_appeals").select("*").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(100),
    ]);
    if (comments.error || appeals.error) throw new Error("Unable to load moderation updates");
    return { comments: comments.data, appeals: appeals.data };
  });

export const getModerationQueue = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) => z.object({ page: z.number().int().min(0) }).parse(input))
  .handler(async ({ data, context }) => {
    const from = data.page * 25;
    const [comments, appeals] = await Promise.all([
      context.supabase.from("comments").select("*", { count: "exact" }).eq("status", "pending").order("created_at").range(from, from + 24),
      context.supabase.from("moderation_appeals").select("*,posts(body,status),comments(body,status)", { count: "exact" }).eq("resolved", false).order("created_at").range(from, from + 24),
    ]);
    if (comments.error || appeals.error) throw new Error("Unable to load review queue");
    return { comments: comments.data, appeals: appeals.data, total: Math.max(comments.count ?? 0, appeals.count ?? 0) };
  });

export const reviewCommunityContent = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) => z.object({ kind: z.enum(["post", "comment"]), id: z.uuid(), status: z.enum(["published", "hidden"]), reason: z.string().trim().min(3).max(500) }).parse(input))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from(data.kind === "post" ? "posts" : "comments")
      .update({ status: data.status, moderation_decision: "manual", moderation_reason: data.reason }).eq("id", data.id).select("id").single();
    if (result.error) throw new Error("Unable to review content");
    const appeals = await context.supabase.from("moderation_appeals")
      .update({ resolved: true, resolution: data.reason })
      .eq(data.kind === "post" ? "post_id" : "comment_id", data.id).eq("resolved", false);
    if (appeals.error) throw new Error("Content updated; appeal resolution could not be saved.");
    return true;
  });

export const setRewardEligibility = createServerFn({ method: "POST" })
  .middleware([requireAdministrator])
  .inputValidator((input) => z.object({ id: z.uuid(), eligible: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    if (data.eligible) {
      const post = await context.supabase.from("posts").select("user_id,is_gallery,forum_country,photo_provenance").eq("id", data.id).eq("status", "published").single();
      if (post.error || !postingRewardAllowed(post.data)) throw new Error("Externally sourced posts cannot earn posting Points");
      const { requireRewardRecipient } = await import("./reward-access.server");
      await requireRewardRecipient(context.supabase, post.data.user_id);
    }
    const result = await context.supabase.from("posts").update({ reward_eligible: data.eligible }).eq("id", data.id).eq("status", "published").select("id").single();
    if (result.error) throw new Error("Only published contributions can be eligible");
    return true;
  });