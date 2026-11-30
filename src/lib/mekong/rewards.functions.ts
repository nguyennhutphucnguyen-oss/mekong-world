import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { rewardConfigSchema, rewardReferenceSchema, shareEvidenceSchema } from "./rewards";
export const saveRewardConfig = createServerFn({ method: "POST" }).middleware([requireFounder]).inputValidator(i => rewardConfigSchema.parse(i)).handler(async ({data,context}) => {
  const r = await context.supabase.rpc("configure_rewards", {_posting:data.posting_points,_rate:data.points_per_pi,_budget:data.planned_budget_pi,_reason:data.reason});
  if(r.error) throw new Error(r.error.message); return true;
});
export const submitShareEvidence = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => shareEvidenceSchema.parse(i)).handler(async ({data,context}) => {
  const { requireRewardRecipient } = await import("./reward-access.server");
  await requireRewardRecipient(context.supabase);
  const post=await context.supabase.from("posts").select("is_gallery,forum_country").eq("id",data.post_id).eq("status","published").single();
  if(post.error)throw new Error("Published post required");
  const origin=new URL(getRequest().url).origin;
  const canonical=post.data.forum_country?`${origin}/world/${post.data.forum_country}?post=${data.post_id}`:post.data.is_gallery?`${origin}/gallery?photo=${data.post_id}`:`${origin}/community?moment=${data.post_id}`;
  if(new URL(data.evidence_url).origin===origin)throw new Error("Copying a MEKONG link alone earns no Points");
  const r = await context.supabase.rpc("submit_reward_share", {_post:data.post_id,_url:data.evidence_url,_note:data.note});
  if(r.error) throw new Error(r.error.code === "23505" ? "This post or share evidence has already been submitted" : r.error.message);
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const challenge=await supabaseAdmin.from("reward_share_claims").update({verification_evidence:{canonical}}).eq("id",r.data).eq("user_id",context.userId).select("id,verification_token").single();
  if(challenge.error)throw new Error("Evidence saved; challenge unavailable, founder review is available");
  return {id:challenge.data.id,token:challenge.data.verification_token,canonical};
});
export const reviewRewardShare = createServerFn({ method: "POST" }).middleware([requireFounder]).inputValidator(i => z.object({id:z.uuid(),approve:z.boolean(),reason:z.string().trim().min(10).max(1000)}).parse(i)).handler(async ({data,context}) => {
  if (data.approve) {
    const claim = await context.supabase.from("reward_share_claims").select("user_id").eq("id", data.id).single();
    if (claim.error) throw new Error("Share claim unavailable");
    const { requireRewardRecipient } = await import("./reward-access.server");
    await requireRewardRecipient(context.supabase, claim.data.user_id);
  }
  const r = await context.supabase.rpc("review_reward_share", {_id:data.id,_approve:data.approve,_reason:data.reason});
  if(r.error) throw new Error(r.error.message); return true;
});
export const getAdminRewards = createServerFn({ method: "POST" }).middleware([requireFounder]).inputValidator(i => z.object({page:z.number().int().min(0).max(100000)}).parse(i)).handler(async ({data,context}) => {
  const db=context.supabase; const start=data.page*25;
  const [settings,summary,transactions,shares,requests,budgets] = await Promise.all([
    db.from("reward_settings").select("*").eq("id","global").single(), db.rpc("reward_summary"),
    db.from("passport_points").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("id").range(start,start+24),
    db.from("reward_share_claims").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("id").range(start,start+24),
    db.from("redemption_requests").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("id").range(start,start+24),
    db.from("reward_budget_entries").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("id").range(start,start+24),
  ]);
  if(settings.error||summary.error||transactions.error||shares.error||requests.error||budgets.error) throw new Error("Reward records unavailable");
  return {settings:settings.data,summary:z.object({lifetime:z.number(),redeemed:z.number(),transactions:z.number()}).parse(summary.data), transactions:transactions.data, shares:shares.data, requests:requests.data,budgets:budgets.data, totals:{transactions:transactions.count??0,shares:shares.count??0,requests:requests.count??0,budgets:budgets.count??0}};
});
export const getMyRewards = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i=>z.object({page:z.number().int().min(0).max(100000)}).parse(i)).handler(async ({data,context})=>{
  const db=context.supabase; const start=data.page*25;
  const [reference,shares,requests] = await Promise.all([db.rpc("reward_reference"),db.from("reward_share_claims").select("id,post_id,status,evidence_url,verification_token,review_note,created_at",{count:"exact"}).eq("user_id",context.userId).order("created_at",{ascending:false}).order("id").range(start,start+24),db.from("redemption_requests").select("id,points,points_per_pi,reference_pi,status,reason,created_at",{count:"exact"}).eq("user_id",context.userId).order("created_at",{ascending:false}).order("id").range(start,start+24)]);
  if(reference.error||shares.error||requests.error) throw new Error("Rewards unavailable");
  return {reference:rewardReferenceSchema.parse(reference.data),shares:shares.data,requests:requests.data,total:Math.max(shares.count??0,requests.count??0)};
});
