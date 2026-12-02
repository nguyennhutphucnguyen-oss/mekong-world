import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { feedbackSchema, feedbackWriteValues, paymentSchema, readAttachments } from "./feedback-validation";
import { ownsProfilePath } from "./validation";
export const saveFeedback = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
.inputValidator((input) => feedbackSchema.parse(input)).handler(async ({ data, context }) => {
  const { id, revision } = data;
  const values = feedbackWriteValues(data);
  const db = context.supabase;
  for (const a of values.attachments) {
    if (!ownsProfilePath(a.path, context.userId)) throw new Error("Invalid media owner");
    const signed = await db.storage.from("community-media").createSignedUrl(a.path, 300);
    if (signed.error) throw new Error("Uploaded media unavailable");
  }
  if (values.place_id) {
    const place = await db.from("places").select("id").eq("id", values.place_id).eq("is_published", true).is("deleted_at", null).single();
    if (place.error) throw new Error("Selected place unavailable");
  }
  if (id) {
    const original = await db.from("posts").select("is_feedback,is_simple_moment,is_gallery,is_flow,forum_country").eq("id", id).eq("user_id", context.userId).single();
    if (original.error || original.data.is_simple_moment || original.data.is_gallery || original.data.is_flow || original.data.forum_country) throw new Error("Your Feedback review is unavailable");
  }
  const payload = values;
  const result = id
    ? await db.from("posts").update(payload).eq("id", id).eq("user_id", context.userId).eq("revision", revision).select("id,is_draft,revision,audience").single()
    : await db.from("posts").insert({ ...payload, user_id: context.userId }).select("id,is_draft,revision,audience").single();
  if (result.error) throw new Error(id ? "Review changed or unavailable. Reload before editing." : result.error.message);
  if (!id || (data.audience !== undefined && data.audience !== result.data.audience)) {
    const choice = data.audience ?? "public";
    const privacy = await db.rpc("set_my_media_controls", { _post: result.data.id, _visibility: choice === "only_me" ? "private" : choice, _download: choice === "public" });
    if (privacy.error) throw new Error("Post privacy could not be saved");
  }
  if (result.data.is_draft) return { id: result.data.id, revision: result.data.revision, status: "draft", reason: "Draft saved privately." };
  const { moderateSubmission } = await import("./submission-moderation.server");
  return { id: result.data.id, revision: result.data.revision, ...await moderateSubmission(db, context.userId, "post", result.data.id) };
});
export const getEditableFeedback = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
.inputValidator((input) => z.uuid().parse(input)).handler(async ({ data, context }) => {
  const r = await context.supabase.from("posts").select("*").eq("id", data).eq("user_id", context.userId).single();
  if (r.error) throw new Error("Your review is unavailable");
  const attachments = readAttachments(r.data.attachments);
  return { ...r.data, attachments: attachments.length ? attachments : r.data.media_path ? [{ path: r.data.media_path, type: r.data.media_type === "video" ? "video" as const : "image" as const, caption: "" }] : [] };
});
export const getPaymentAccess = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
.inputValidator((input) => z.uuid().parse(input)).handler(async ({ data, context }) => {
  const [founder, place, corrections] = await Promise.all([
    context.supabase.rpc("is_founder"),
    context.supabase.from("places").select("verified,owner_id").eq("id",data).single(),
    context.supabase.from("payment_corrections").select("*").eq("place_id",data).eq("resolved",false).order("created_at",{ascending:false}).limit(50),
  ]);
  if (place.error || founder.error || corrections.error) throw new Error("Payment information unavailable");
  return { founder: founder.data === true, canManage: founder.data === true || (place.data.verified && place.data.owner_id === context.userId), corrections: corrections.data };
});
export const savePaymentMethods = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
.inputValidator((input) => paymentSchema.parse(input)).handler(async ({ data, context }) => {
  const r = await context.supabase.rpc("save_business_payment_methods",{_place:data.place_id,_methods:data.methods,_note:data.note});
  if (r.error) throw new Error(r.error.message); return true;
});
/** Retired: public payment-method suggestions are closed; only verified owners or the app owner edit payment methods. */
export const suggestPaymentCorrection = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
.handler(async () => { throw new Error("Payment methods can only be changed by the verified business owner."); });
export const resolvePaymentCorrection = createServerFn({method:"POST"}).middleware([requireActiveAccount])
.inputValidator((input)=>z.uuid().parse(input)).handler(async({data,context})=>{
  const role=await context.supabase.rpc("is_founder"); if(role.data!==true) throw new Error("Founder required");
  const r=await context.supabase.from("payment_corrections").update({resolved:true}).eq("id",data); if(r.error)throw new Error(r.error.message); return true;
});

export const findFeedbackPlaces = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
.inputValidator(input=>z.object({name:z.string().trim().min(2).max(120),address:z.string().trim().max(300)}).parse(input))
.handler(async({data,context})=>{
  const db=context.supabase;
  const query=(column:"name"|"name_vi"|"address",term:string)=>db.from("places").select("id,name,name_vi,address,city,country_code,locality,owner_id,is_demo,is_published").eq("is_published",true).is("deleted_at",null).ilike(column,`%${term}%`).order("name").limit(20);
  const rows=await Promise.all([query("name",data.name),query("name_vi",data.name),...(data.address.length>=3?[query("address",data.address)]:[])]);
  if(rows.some(r=>r.error))throw new Error("Place matches unavailable");
  return [...new Map(rows.flatMap(r=>r.data??[]).map(p=>[p.id,p])).values()].slice(0,20);
});
