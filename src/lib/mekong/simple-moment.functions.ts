import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { simpleMomentSchema } from "./simple-moment";
import { ownsProfilePath } from "./validation";
import { countryName } from "./countries";
export const getEditableSimpleMoment = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator(i => z.uuid().parse(i)).handler(async ({ data, context }) => {
  const [post, location] = await Promise.all([context.supabase.from("posts").select("*").eq("id", data).eq("user_id", context.userId).eq("is_simple_moment", true).single(), context.supabase.from("post_location_evidence").select("country_code,locality,source").eq("post_id", data).eq("user_id", context.userId).maybeSingle()]);
  if (post.error || location.error) throw new Error("Your moment is unavailable"); return { post: post.data, location: location.data };
});
export const detectMomentLocation = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), consent: z.literal(true), language: z.enum(["en", "vi"]) }).parse(i)).handler(async ({ data }) => {
  const { lookupLocation } = await import("./global-location.server"); return lookupLocation(data);
});
export const saveSimpleMoment = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => simpleMomentSchema.parse(i)).handler(async ({ data, context }) => {
  if (!ownsProfilePath(data.path, context.userId)) throw new Error("Use your own media");
  if (data.id) { const old = await context.supabase.from("posts").select("media_path,is_flow,photo_provenance").eq("id", data.id).eq("user_id", context.userId).eq("is_simple_moment", true).eq("revision", data.revision).single(); if (old.error) throw new Error("Moment changed; reload before editing"); }
  const upload = await context.supabase.storage.from("community-media").download(data.path);
  if (upload.error || !upload.data || upload.data.size > (data.type === "video" ? 10 : 20) * 1024 * 1024) throw new Error("Media unavailable or too large");
  const type = upload.data.type;
  if (!(data.type === "video" ? type === "video/mp4" : ["image/jpeg", "image/png"].includes(type))) throw new Error("Use JPEG/PNG photos or H.264 MP4 videos");
  const bytes = new Uint8Array(await upload.data.arrayBuffer());
  const privacy = await import("./media-privacy");
  const cleaned = type === "image/jpeg" ? privacy.stripJpegMetadata(bytes) : type === "image/png" ? privacy.stripPngMetadata(bytes) : privacy.stripMp4LocationMetadata(bytes);
  let evidence = data.visibility === "hidden" ? null : data.location;
  if (evidence?.source === "photo_metadata") {
    const exifr = await import("exifr"); const tags: unknown = await exifr.gps(bytes).catch(() => null);
    const coordinates = z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }).safeParse(tags);
    // Client GPS claims cannot become metadata evidence if the uploaded file has none.
    evidence = coordinates.success ? { ...evidence, ...coordinates.data } : null;
  }
  if (data.place_id) { const p = await context.supabase.from("places").select("country_code,city,locality,is_demo,is_published,deleted_at").eq("id", data.place_id).single(); if (p.error || p.data.is_demo || !p.data.is_published || p.data.deleted_at || p.data.country_code !== data.country) throw new Error("Confirm a genuine place in the selected country"); }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Never overwrite an original referenced by another post or by Flow.
  const nextPath = `${context.userId}/${crypto.randomUUID()}.${type === "video/mp4" ? "mp4" : type === "image/png" ? "png" : "jpg"}`;
  const stored = await context.supabase.storage.from("community-media").upload(nextPath, new Blob([new Uint8Array(cleaned)], { type }), { contentType: type });
  if (stored.error) throw new Error("Media privacy processing failed; nothing was published");
  const values = { ...data, path: nextPath, provenance: { ...data.provenance, province: data.country && data.visibility === "public" ? countryName(data.country) : "", locality: data.visibility === "public" ? data.locality : "" } };
  const saved = await supabaseAdmin.rpc("save_simple_moment", { _user: context.userId, _values: values, _location: evidence });
  const row = saved.data?.[0]; if (saved.error || !row) throw new Error(saved.error?.message ?? "Moment could not be saved");
  const { moderateSubmission } = await import("./submission-moderation.server");
  const result = await moderateSubmission(context.supabase, context.userId, "post", row.post_id);
  return { id: row.post_id, revision: row.post_revision, ...result, destination: data.type === "image" ? "beauty" as const : "flow" as const, is_draft: data.is_draft };
});