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
      .select("user_id,status,is_draft,media_visibility,media_path,attachments")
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
      .select("user_id,status,is_draft,media_visibility,media_path,attachments")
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
export const setMyMediaControls = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(input => z.object({ postId: z.uuid(), visibility: z.enum(["public", "private", "withdrawn"]), allowDownload: z.boolean() }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("set_my_media_controls", { _post: data.postId, _visibility: data.visibility, _download: data.allowDownload });
    if (result.error || !result.data) throw new Error("Your media controls could not be saved");
    return true;
  });

export const getPublicDownload = createServerFn({ method: "GET" }).inputValidator(input => z.object({ postId: z.uuid(), index: z.number().int().min(0).max(7).default(0) }).parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Download unavailable");
    const { publicDatabase } = await import("./public-db.server");
    const db = publicDatabase(url, key);
    const permission = await db.rpc("public_download_permission", { _post: data.postId });
    if (permission.error || !permission.data) throw new Error("The author has not permitted this download");
    const row = await db.from("posts").select("id,media_path,media_type,attachments,photo_provenance,profiles!posts_user_id_fkey(username,handle)").eq("id", data.postId).single();
    if (row.error) throw new Error("Public original unavailable");
    const attachments = readAttachments(row.data.attachments);
    const media = attachments.length ? attachments[data.index] : data.index === 0 ? { path: row.data.media_path, type: row.data.media_type } : null;
    if (!media?.path) throw new Error("Media unavailable");
    const { signAuthorizedMedia } = await import("./media.server");
    const signedUrl = await signAuthorizedMedia(media.path);
    const p = row.data.photo_provenance;
    const provenance = p && typeof p === "object" && !Array.isArray(p) ? p : {};
    return { url: signedUrl, type: media.type, postId: row.data.id,
      author: typeof provenance["credit"] === "string" && provenance["credit"] ? provenance["credit"] : row.data.profiles?.username ?? "MEKONG WORLD contributor",
      license: typeof provenance["license"] === "string" && provenance["license"] ? provenance["license"] : "Author permission for attributed lawful reuse; no endorsement or reward rights.",
      source: typeof provenance["source_url"] === "string" ? provenance["source_url"] : "" };
  });
