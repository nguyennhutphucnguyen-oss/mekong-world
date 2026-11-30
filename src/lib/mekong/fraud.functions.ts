import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { fraudReviewSchema, blueskyPost, publicShareEvidence } from "./fraud";
export const getFraudCases = createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({page:z.number().int().min(0).max(100000),admin:z.boolean()}).parse(i)).handler(async({data,context})=>{
  if(data.admin) { const f=await context.supabase.rpc("is_founder"); if(f.data!==true)throw new Error("Founder permission required"); }
  let q=context.supabase.from("fraud_cases").select("*,fraud_appeals(id,reason,created_at)",{count:"exact"});
  if(!data.admin)q=q.eq("user_id",context.userId);
  const r=await q.order("created_at",{ascending:false}).order("id").range(data.page*25,data.page*25+24);
  if(r.error)throw new Error("Fraud reviews unavailable");return {rows:r.data.map(c=>({...c,fraud_appeals:c.fraud_appeals?[c.fraud_appeals]:[]})),total:r.count??0};
});
export const reviewFraudCase=createServerFn({method:"POST"}).middleware([requireFounder]).inputValidator(i=>fraudReviewSchema.parse(i)).handler(async({data,context})=>{
  const r=await context.supabase.rpc("review_fraud_case",{_actor:context.userId,_id:data.id,_clear:data.clear,_reason:data.reason});if(r.error)throw new Error(r.error.message);return true;
});
export const appealFraudCase=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({id:z.uuid(),reason:z.string().trim().min(10).max(1000)}).parse(i)).handler(async({data,context})=>{
  const r=await context.supabase.rpc("appeal_fraud_case",{_id:data.id,_reason:data.reason});if(r.error)throw new Error("Appeal unavailable or already submitted");return true;
});
export const checkPublicShare=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.uuid().parse(i)).handler(async({data,context})=>{
  const c=await context.supabase.from("reward_share_claims").select("*").eq("id",data).eq("user_id",context.userId).single();
  if(c.error||c.data.status!=="pending")throw new Error("Your pending share required");
  const parsed=blueskyPost(c.data.evidence_url);if(!parsed)return {approved:false,reason:"This provider requires founder evidence review."};
  const evidence=z.object({canonical:z.string()}).safeParse(c.data.verification_evidence);
  if(!evidence.success)return {approved:false,reason:"Submit a new share with an ownership challenge."};
  try {
    const resolve=new URL("https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle");resolve.searchParams.set("handle",parsed.actor);
    let did=parsed.actor;
    if(!did.startsWith("did:")){const r=await fetch(resolve,{signal:AbortSignal.timeout(5000),redirect:"error"});if(!r.ok)throw new Error();did=z.object({did:z.string().startsWith("did:")}).parse(await r.json()).did;}
    const api=new URL("https://public.api.bsky.app/xrpc/app.bsky.feed.getPosts");api.searchParams.set("uris",`at://${did}/app.bsky.feed.post/${parsed.key}`);
    const response=await fetch(api,{signal:AbortSignal.timeout(5000),redirect:"error"});if(!response.ok)throw new Error();
    const result=z.object({posts:z.array(z.object({uri:z.string(),author:z.object({did:z.string()}),record:z.object({text:z.string(),createdAt:z.string(),facets:z.array(z.object({features:z.array(z.object({uri:z.string().optional()}))})).optional()})}))}).parse(await response.json());
    const post=result.posts[0];
    const links=post?.record.facets?.flatMap(f=>f.features.flatMap(v=>v.uri?[v.uri]:[]))??[];
    const timestamp=Date.parse(post?.record.createdAt??"");
    if(!post||post.author.did!==did||!Number.isFinite(timestamp)||timestamp>Date.now()+60000||!publicShareEvidence(post.record.text,links,c.data.verification_token,evidence.data.canonical))return {approved:false,reason:"A public post with the exact MEKONG link and your ownership code is required; founder review remains available."};
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const r=await supabaseAdmin.rpc("finalize_public_share",{_id:data,_user:context.userId,_did:did,_uri:post.uri});
    if(r.error)throw new Error();return {approved:r.data===true,reason:r.data===true?"Public share verified: +3 Points.":"Share evidence recorded; reward eligibility needs founder review."};
  }catch{return {approved:false,reason:"Public evidence could not be verified. Your share remains pending for founder review."};}
});