import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { visitEvidenceSchema } from "./fraud";
import { requireAdministrator } from "./account-middleware";
export const getMediaTrustQueue = createServerFn({method:"POST"}).middleware([requireAdministrator])
  .inputValidator(input=>z.object({page:z.number().int().min(0).max(100000),all:z.boolean()}).parse(input)).handler(async({data,context})=>{
    let query=context.supabase.from("media_occurrences").select("*,media_assets!inner(media_type,perceptual_hash,width,height,metadata,video_evidence,safety,authenticity,reason,checked_at,ai_calls,cache_hits)",{count:"exact"});
    if(!data.all)query=query.neq("decision","approve");
    const r=await query.order("created_at",{ascending:false}).order("id").range(data.page*20,data.page*20+19);
    if(r.error)throw new Error("Media review queue unavailable");
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const rows=[];
    for(const item of r.data) { const signed=await supabaseAdmin.storage.from(item.bucket).createSignedUrl(item.path,300);rows.push({...item,media_assets:{...item.media_assets,perceptual_hash:typeof item.media_assets.perceptual_hash === "string" ? item.media_assets.perceptual_hash : null},preview:signed.data?.signedUrl??null}); }
    const usage=await context.supabase.rpc("media_usage_summary");
    if(usage.error)throw new Error("Media usage unavailable");
    return {rows,total:r.count??0,usage:z.object({assets:z.number(),ai_calls:z.number(),cache_hits:z.number(),pending:z.number(),video_blockers:z.number()}).parse(usage.data)};
  });
export const recheckPostMedia = createServerFn({method:"POST"}).middleware([requireAdministrator])
  .inputValidator(input=>z.object({id:z.uuid(),retry:z.boolean()}).parse(input)).handler(async({data,context})=>{
    const row=await context.supabase.from("posts").select("id,user_id,is_draft,status").eq("id",data.id).single();
    if(row.error||row.data.is_draft)throw new Error("Post unavailable or private draft");
    if(row.data.status!=="pending")throw new Error("Only pending posts can be checked; editing resets checks");
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const reset=await supabaseAdmin.from("posts").update({moderation_decision:"unchecked",moderation_reason:""}).eq("id",row.data.id).eq("status","pending");
    if(reset.error)throw new Error("Unable to start pending media checks");
    const {moderateSubmission}=await import("./submission-moderation.server");
    const result=await moderateSubmission(supabaseAdmin,row.data.user_id,"post",row.data.id,data.retry);
    await context.supabase.from("posts").select("id").eq("id",data.id).single();
    await supabaseAdmin.from("admin_audit_logs").insert({actor_id:context.userId,action:"media_recheck",entity_type:"posts",entity_id:data.id,details:{retry:data.retry,decision:result.decision}});
    return result;
  });
export const reviewMediaEvidence = createServerFn({method:"POST"}).middleware([requireAdministrator])
  .inputValidator(input=>z.object({id:z.uuid(),approve:z.boolean(),note:z.string().trim().min(10).max(1000),original:z.boolean(),visit:z.boolean(),visitEvidence:visitEvidenceSchema}).parse(input))
  .handler(async({data,context})=>{
    const row=await context.supabase.from("posts").select("*").eq("id",data.id).single();if(row.error)throw new Error("Post unavailable");
    if(data.approve) {
      const {checkCommunityContent}=await import("./moderation.server");
      const checked=await checkCommunityContent({text:JSON.stringify({body:row.data.body,captions:row.data.attachments,items:row.data.review_items,attribution:row.data.photo_provenance}),context:"Administrator evidence review. Respect honest negative reviews; reject fabricated experiences. Media safety is checked separately.",mediaChecksComplete:true});
      if(checked.decision!=="approve")throw new Error(checked.reason);
    }
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const r=await supabaseAdmin.rpc("finalize_media_evidence",{_actor:context.userId,_id:data.id,_approve:data.approve,_note:data.note,_original:data.original,_visit:data.visit,_revision:row.data.revision,_visit_evidence:data.visitEvidence});
    if(r.error||!r.data)throw new Error("Evidence review cannot approve unchecked media, videos, sourced originals or unsupported visits");return true;
  });
export const recheckPlaceMedia = createServerFn({method:"POST"}).middleware([requireAdministrator])
  .inputValidator(input=>z.uuid().parse(input)).handler(async({data,context})=>{
    const row=await context.supabase.from("places").select("cover_path,gallery_paths").eq("id",data).single();if(row.error)throw new Error("Place unavailable");
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");const {checkSharedMedia}=await import("./media-check.server");
    const paths=[...new Set([row.data.cover_path,...row.data.gallery_paths].filter((p):p is string=>!!p))];const checks=[];
    for(const path of paths)checks.push(await checkSharedMedia(supabaseAdmin,{bucket:"place-media",path,type:"image",userId:path.split("/")[0]??context.userId,entityId:data,entityType:"place",revision:0,source:"original",retry:true}));
    const state=checks.some(c=>c.decision==="reject")?"rejected":checks.some(c=>c.decision==="review")?"review":"approved";
    const r=await supabaseAdmin.from("places").update({media_review_state:state}).eq("id",data);if(r.error)throw new Error("Place media remains private");
    await supabaseAdmin.from("admin_audit_logs").insert({actor_id:context.userId,action:"place_media_recheck",entity_type:"places",entity_id:data,details:{state}});
    return {state};
  });