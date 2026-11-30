import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireActiveAccount } from "./account-middleware";
import { readAttachments } from "./feedback-validation";
import { canReadMomentMedia } from "./media-access";
const inputSchema = z.object({ postId: z.uuid(), index: z.number().int().min(0).max(7).optional(), attachmentPath: z.string().min(1).max(300).optional() });
export const getPublishedMomentMedia = createServerFn({ method: "GET" })
  .inputValidator((input) => inputSchema.parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Media unavailable");
    const db = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
            headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const { data: post, error } = await db
      .from("posts")
      .select("user_id,status,is_draft,media_path,attachments")
      .eq("id", data.postId)
      .eq("status", "published")
      .maybeSingle();
    if (error || !post || !canReadMomentMedia(post, null, false))
      throw new Error("Media unavailable");
    const { signAuthorizedMedia } = await import("./media.server");
    const attachments = readAttachments(post.attachments);
    const attachment = data.attachmentPath ? attachments.find(a => a.path === data.attachmentPath) : data.index === undefined ? null : attachments[data.index];
    if ((data.index !== undefined || (data.attachmentPath !== undefined && data.attachmentPath !== post.media_path)) && !attachment) throw new Error("Media unavailable");
    return signAuthorizedMedia(attachment?.path ?? post.media_path);
  });
export const getMemberMomentMedia = createServerFn({ method: "GET" })
  .middleware([requireActiveAccount])
  .inputValidator((input) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: post, error } = await context.supabase
      .from("posts")
      .select("user_id,status,is_draft,media_path,attachments")
      .eq("id", data.postId)
      .maybeSingle();
    if (error || !post) throw new Error("Media unavailable");
    let isAdmin = false;
    if (post.status !== "published" && post.user_id !== context.userId) {
      const role = await context.supabase.rpc("has_role", {
        _user_id: context.userId,
        _role: "admin",
      });
      isAdmin = role.data === true;
    }
    if (!canReadMomentMedia(post, context.userId, isAdmin)) throw new Error("Media unavailable");
    const { signAuthorizedMedia } = await import("./media.server");
    const attachments = readAttachments(post.attachments);
    const attachment = data.attachmentPath ? attachments.find(a => a.path === data.attachmentPath) : data.index === undefined ? null : attachments[data.index];
    if ((data.index !== undefined || (data.attachmentPath !== undefined && data.attachmentPath !== post.media_path)) && !attachment) throw new Error("Media unavailable");
    return signAuthorizedMedia(attachment?.path ?? post.media_path);
  });
