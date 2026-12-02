import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { UPLOAD_BUCKETS, validUploadPath } from "./upload-budget";
import { captureEvidenceSchema } from "./moment-distribution";
import {coverFileError} from "./profile-cover";

export const secureMediaUpload = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator((input: FormData) => {
    if (!(input instanceof FormData)) throw new Error("Choose a media file");
    const file = input.get("file");
    if (!(file instanceof Blob) || file.size < 1 || file.size > 20 * 1024 * 1024) throw new Error("Use a file up to 20 MB");
    return { file, bucket: z.enum(UPLOAD_BUCKETS).parse(input.get("bucket")), path: z.string().max(300).parse(input.get("path")), locationConsent: input.get("locationConsent") === "true" };
  }).handler(async ({ data, context }) => {
    if (!validUploadPath(data.path, context.userId)) throw new Error("Use your own upload path");
    if(data.bucket==="profile-media"&&data.path.split("/")[1]?.startsWith("cover-")){
      const failure=coverFileError(data.file);if(failure)throw new Error(failure);
      if(data.file.type!=="image/webp")throw new Error("Cover uploads must be WebP");
    }
    if (data.bucket === "flow-music") {
      const founder = await context.supabase.rpc("is_founder");
      if (founder.error || !founder.data) throw new Error("Founder permission required");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admission = await supabaseAdmin.rpc("reserve_media_upload", { _user: context.userId, _bucket: data.bucket, _path: data.path, _bytes: data.file.size });
    if (admission.error || !admission.data) throw new Error(admission.error?.message ?? "Uploads are temporarily held for resource review. Existing Points are unchanged.");
    try {
      const { sanitizeMedia } = await import("./media-privacy");
      const original = new Uint8Array(await data.file.arrayBuffer());
      let captureEvidence: { latitude: number; longitude: number } | null = null;
      if (data.locationConsent && data.bucket === "community-media" && data.file.type.startsWith("image/")) {
        const exifr = await import("exifr");
        const parsed = captureEvidenceSchema.safeParse(await exifr.gps(original).catch(() => null));
        if (parsed.success) captureEvidence = parsed.data;
      }
      const bytes = sanitizeMedia(original, data.file.type, data.bucket === "flow-music");
      const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
      const sha = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
      const previous = await supabaseAdmin.from("media_upload_admissions").select("id").eq("user_id", context.userId).eq("sha256", sha).eq("state", "ready").limit(1);
      if (previous.error) throw new Error("Duplicate check unavailable");
      if (previous.data.length && data.bucket === "community-media") throw new Error("This media is already uploaded. Edit or share its existing moment instead.");
      const upload = await supabaseAdmin.storage.from(data.bucket).upload(data.path, new Blob([new Uint8Array(bytes)], { type: data.file.type }), { contentType: data.file.type });
      if (upload.error) throw new Error("Upload could not be stored");
      const complete = await supabaseAdmin.from("media_upload_admissions").update({ state: "ready", sha256: sha, capture_evidence: captureEvidence }).eq("id", admission.data).eq("state", "processing").select("id").single();
      if (complete.error) { await supabaseAdmin.storage.from(data.bucket).remove([data.path]); throw new Error("Upload verification failed"); }
      return { path: data.path };
    } catch (error) {
      await supabaseAdmin.from("media_upload_admissions").update({ state: "failed" }).eq("id", admission.data);
      throw error;
    }
  });

export const getUploadControls = createServerFn({ method: "GET" }).middleware([requireFounder]).handler(async ({ context }) => {
  const settings = await context.supabase.from("media_upload_settings").select("*").eq("id", true).single();
  if (settings.error) throw new Error("Upload controls unavailable");
  return settings.data;
});
export const configureUploadControls = createServerFn({ method: "POST" }).middleware([requireFounder])
  .inputValidator(i => z.object({ stopped: z.boolean(), bytes: z.number().int().min(20 * 1024 * 1024).max(10 * 1024 * 1024 * 1024), processing: z.number().int().min(1).max(10000), reason: z.string().trim().min(5).max(500) }).parse(i))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("configure_media_uploads", { _stopped: data.stopped, _bytes: data.bytes, _processing: data.processing, _reason: data.reason });
    if (result.error) throw new Error("Upload controls could not be saved");
    return true;
  });