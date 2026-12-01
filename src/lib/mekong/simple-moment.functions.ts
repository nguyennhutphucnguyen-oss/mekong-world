import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { simpleMomentSchema } from "./simple-moment";
import { ownsProfilePath } from "./validation";
import { countryName } from "./countries";
import { captureEvidenceSchema, publicGeography } from "./moment-distribution";
export const getEditableSimpleMoment = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator(i => z.uuid().parse(i)).handler(async ({ data, context }) => {
  const [post, location] = await Promise.all([context.supabase.from("posts").select("*").eq("id", data).eq("user_id", context.userId).eq("is_simple_moment", true).single(), context.supabase.from("post_location_evidence").select("country_code,locality,source").eq("post_id", data).eq("user_id", context.userId).maybeSingle()]);
  if (post.error || location.error) throw new Error("Your moment is unavailable"); return { post: post.data, location: location.data };
});
export const detectMomentLocation = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), consent: z.literal(true), language: z.enum(["en", "vi"]) }).parse(i)).handler(async ({ data }) => {
  const { lookupLocation } = await import("./global-location.server"); return lookupLocation(data);
});
export const saveSimpleMoment = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => simpleMomentSchema.parse(i)).handler(async ({ data, context }) => {
  if(data.repost_of){
    const allowed=await context.supabase.rpc("public_download_permission",{_post:data.repost_of});
    if(allowed.error||!allowed.data)throw new Error("The original author no longer permits reuse");
    const original=await context.supabase.from("posts").select("photo_provenance,profiles!posts_user_id_fkey(username)").eq("id",data.repost_of).single();
    if(original.error)throw new Error("Public original unavailable");
    const p=original.data.photo_provenance;const values=p&&typeof p==="object"&&!Array.isArray(p)?p:{};
    data.provenance={...data.provenance,source:"external",credit:typeof values["credit"]==="string"&&values["credit"]?values["credit"]:original.data.profiles?.username??"MEKONG WORLD contributor",license:typeof values["license"]==="string"&&values["license"]?values["license"]:"Author permission for attributed lawful reuse",source_url:typeof values["source_url"]==="string"&&values["source_url"]?values["source_url"]:`${new URL(getRequest().url).origin}/community?moment=${data.repost_of}`};
  }
  if (!ownsProfilePath(data.path, context.userId)) throw new Error("Use your own media");
  if (data.id) { const old = await context.supabase.from("posts").select("media_path,is_flow,photo_provenance").eq("id", data.id).eq("user_id", context.userId).eq("is_simple_moment", true).eq("revision", data.revision).single(); if (old.error) throw new Error("Moment changed; reload before editing"); }
  const upload = await context.supabase.storage.from("community-media").download(data.path);
  if (upload.error || !upload.data || upload.data.size > (data.type === "video" ? 10 : 20) * 1024 * 1024) throw new Error("Media unavailable or too large");
  const type = upload.data.type;
  if (!(data.type === "video" ? type === "video/mp4" : ["image/jpeg", "image/png"].includes(type))) throw new Error("Use JPEG/PNG photos or H.264 MP4 videos");
  const bytes = new Uint8Array(await upload.data.arrayBuffer());
  const privacy = await import("./media-privacy");
  // Validate all new uploads through shared sanitation without duplicating storage.
  if (type === "image/jpeg") privacy.stripJpegMetadata(bytes); else if (type === "image/png") privacy.stripPngMetadata(bytes); else privacy.stripMp4LocationMetadata(bytes);
  let evidence = data.visibility === "hidden" ? null : data.location;
  if (evidence?.source === "photo_metadata") {
    // Stored media is sanitized already. Only owner-bound server extraction before sanitation is evidence.
    const admission = await context.supabase.from("media_upload_admissions").select("capture_evidence").eq("user_id", context.userId).eq("bucket", "community-media").eq("path", data.path).eq("state", "ready").maybeSingle();
    if (admission.error) throw new Error("Capture evidence unavailable");
    const coordinates = captureEvidenceSchema.safeParse(admission.data?.capture_evidence);
    // Client GPS claims cannot become metadata evidence if the uploaded file has none.
    evidence = coordinates.success ? { ...evidence, ...coordinates.data } : null;
  }
  if (data.place_id) { const p = await context.supabase.from("places").select("country_code,city,locality,is_demo,is_published,deleted_at").eq("id", data.place_id).single(); if (p.error || p.data.is_demo || !p.data.is_published || p.data.deleted_at || p.data.country_code !== data.country) throw new Error("Confirm a genuine place in the selected country"); }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const nextPath = data.path;
  const geography = publicGeography(data.country, data.locality, data.visibility);
  const values = { ...data, path: nextPath, provenance: { ...data.provenance, ...(data.repost_of?{repost_of:data.repost_of}:{}), continent: geography.continent, province: geography.country ? countryName(geography.country) : "", locality: geography.locality } };
  const saved = await supabaseAdmin.rpc("save_simple_moment", { _user: context.userId, _values: values, _location: evidence });
  const row = saved.data?.[0]; if (saved.error || !row) throw new Error(saved.error?.message ?? "Moment could not be saved");
  let savedRevision=row.post_revision;
  if (data.audience) { const audience = await supabaseAdmin.from("posts").update({ audience: data.audience }).eq("id",row.post_id).eq("user_id",context.userId).eq("revision",row.post_revision).eq("status","pending").select("revision").single(); if(audience.error) throw new Error("Audience could not be saved; retry your moment"); savedRevision=audience.data.revision; }
  const { moderateSubmission } = await import("./submission-moderation.server");
  const result = await moderateSubmission(context.supabase, context.userId, "post", row.post_id);
  return { id: row.post_id, revision: savedRevision, ...result, destination: data.type === "image" ? "beauty" as const : "flow" as const, is_draft: data.is_draft };
});