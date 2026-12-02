import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { gallerySchema, localityLookupSchema } from "./gallery-validation";
import { ownsProfilePath } from "./validation";
import { postSelect } from "./data.functions";
export const getGallery = createServerFn({ method: "GET" })
  .inputValidator(input => z.object({ page: z.number().int().min(0).max(100000), photo: z.uuid().optional() }).parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Gallery unavailable");
    const { viewerDatabase } = await import("./public-db.server");
    const db = await viewerDatabase(url, key);
    const ranking = data.photo ? null : await db.rpc("public_beauty_ranking",{_page:data.page});
    if(ranking?.error)throw new Error("Gallery ranking unavailable");
    const ids=ranking?.data?.map(p=>p.post_id)??[];
    let query = db.from("posts").select(postSelect, { count: "exact" }).eq("status", "published").eq("audience","public").eq("is_draft", false).eq("metric_eligible",true);
    query = data.photo ? query.eq("id",data.photo) : query.in("id",ids.length?ids:["00000000-0000-0000-0000-000000000000"]);
    const r = await query.order("created_at", { ascending: false }).order("id").limit(24);
    if (r.error) throw new Error("Gallery unavailable");
    const { signProfileMedia } = await import("./media.server");
    const { safePublicPhoto } = await import("./public-photo.server");
    const eligible = await safePublicPhoto(db, r.data);
    const posts=data.photo?eligible:[...eligible].sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
    return { posts, total: data.photo?posts.length:Number(ranking?.data?.[0]?.total??0), avatars: await signProfileMedia(posts.flatMap(p => [{ownerId:p.user_id,path:p.profiles?.avatar_path}, ...p.comments.map(c => ({ownerId:c.user_id,path:c.profiles?.avatar_path}))])) };
  });
export const getEditableGalleryPhoto = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
  .inputValidator(input => z.uuid().parse(input)).handler(async ({ data, context }) => {
    const r = await context.supabase.from("posts").select("*").eq("id", data).eq("user_id", context.userId).eq("is_gallery", true).single();
    if (r.error) throw new Error("Your photo is unavailable"); return r.data;
  });
export const saveGalleryPhoto = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(input => gallerySchema.parse(input)).handler(async ({ data, context }) => {
    if (!ownsProfilePath(data.path, context.userId)) throw new Error("Invalid photo owner");
    const image = await context.supabase.storage.from("community-media").download(data.path);
    if (image.error || !image.data || !["image/jpeg", "image/png", "image/webp"].includes(image.data.type) || image.data.size > 20 * 1024 * 1024) throw new Error("Use JPEG, PNG or WebP photos up to 20 MB");
    const hash = await crypto.subtle.digest("SHA-256", await image.data.arrayBuffer());
    const sha256 = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
    const values = { is_gallery: true, is_feedback: false, body: data.body, photo_provenance: { ...data.provenance, sha256, duplicate_detection: "unchecked", synthetic_detection: "unchecked" }, language: data.language,
      media_path: data.path, media_type: "image", attachments: [{ path: data.path, type: "image", caption: data.body }], latitude: data.latitude, longitude: data.longitude, gps_consent: data.gps_consent,
      status: "pending", moderation_decision: "unchecked", moderation_reason: "", reward_eligible: false, is_draft: false, rating: null, price_vnd: null, visit_date: null, review_items: [], address: data.provenance.locality, business_name: "", food_name: "" };
    const r = data.id
      ? await context.supabase.from("posts").update(values).eq("id", data.id).eq("user_id", context.userId).eq("is_gallery", true).eq("revision", data.revision).select("id,revision,audience").single()
      : await context.supabase.from("posts").insert({ ...values, user_id: context.userId }).select("id,revision,audience").single();
    if (r.error) throw new Error(data.id ? "Photo changed or unavailable; reload before editing" : r.error.message);
    if (!data.id || (data.audience !== undefined && data.audience !== r.data.audience)) {
      const choice = data.audience ?? "public";
      const privacy = await context.supabase.rpc("set_my_media_controls", { _post: r.data.id, _visibility: choice === "only_me" ? "private" : choice, _download: choice === "public" });
      if (privacy.error) throw new Error("Post privacy could not be saved");
    }
    const { moderateSubmission } = await import("./submission-moderation.server");
    return { ...r.data, ...await moderateSubmission(context.supabase, context.userId, "post", r.data.id) };
  });
export const detectGalleryLocality = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
  .inputValidator(input => localityLookupSchema.parse(input))
  .handler(async ({ data }) => {
    const {lookupLocation}=await import("./global-location.server");
    const location=await lookupLocation(data);
    return location?{province:location.region,locality:location.city||location.locality}:null;
  });
