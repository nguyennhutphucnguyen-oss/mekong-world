import {createServerFn} from "@tanstack/react-start";
import {z} from "zod";
import {requireActiveAccount} from "./account-middleware";
import {notificationPostAllowed,type NotificationTarget} from "./notification-target";

export const resolveNotificationTarget=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(input=>z.object({id:z.uuid(),actorId:z.uuid().optional()}).strict().parse(input)).handler(async({data,context}):Promise<NotificationTarget>=>{
  const db=context.supabase,viewer=context.userId;
  const row=await db.from("notifications").select("type,actor_id,actor_ids,post_id,comment_id,place_id,quote_id").eq("user_id",viewer).eq("id",data.id).maybeSingle();
  if(row.error||!row.data)return {kind:"unavailable"};
  const n=row.data, actor=data.actorId ?? n.actor_id ?? n.actor_ids[0];
  if(data.actorId||n.type==="follow"||(!n.post_id&&n.type==="share")){
    if(!actor||!n.actor_ids.includes(actor)&&n.actor_id!==actor)return {kind:"unavailable"};
    const blocked=await db.rpc("privacy_blocked",{_a:viewer,_b:actor});
    if(blocked.error||blocked.data)return {kind:"unavailable"};
    const profile=await db.from("profiles").select("handle:public_handle").eq("id",actor).maybeSingle();
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const control=await supabaseAdmin.from("account_controls").select("suspended").eq("user_id",actor).maybeSingle();
    return profile.data?.handle&&!control.error&&!control.data?.suspended?{kind:"profile",handle:profile.data.handle}:{kind:"unavailable"};
  }
  if(n.type==="quote_received"||n.type==="quote_accepted"){
    if(!n.quote_id)return {kind:"unavailable"};
    const quote=await db.from("flight_quote_requests").select("id").eq("id",n.quote_id).maybeSingle();
    return quote.data?{kind:n.type==="quote_received"?"journey":"business"}:{kind:"unavailable"};
  }
  if(n.post_id){
    const post=await db.from("posts").select("id,user_id,status,is_draft,media_visibility,audience").eq("id",n.post_id).maybeSingle();
    if(post.error||!post.data)return {kind:"unavailable"};
    const [blocked,follower]=await Promise.all([db.rpc("privacy_blocked",{_a:viewer,_b:post.data.user_id}),db.rpc("privacy_follower",{_viewer:viewer,_owner:post.data.user_id})]);
    if(blocked.error||follower.error||!notificationPostAllowed(post.data,viewer,follower.data===true,blocked.data===true))return {kind:"unavailable"};
    if(n.comment_id){const comment=await db.from("comments").select("id").eq("id",n.comment_id).eq("post_id",n.post_id).eq("status","published").maybeSingle();if(!comment.data)return {kind:"unavailable"};}
    return post.data.user_id===viewer&&(post.data.status!=="published"||post.data.audience!=="public"||post.data.is_draft||post.data.media_visibility!=="public")?{kind:"ownPost",postId:n.post_id,commentId:n.comment_id}:{kind:"post",postId:n.post_id,commentId:n.comment_id};
  }
  if(n.place_id&&(n.type==="business_approved"||n.type==="business_rejected"||n.type==="payment_received"))return {kind:"business"};
  if(n.place_id){const place=await db.from("places").select("id,is_published,owner_id,contributor_id,deleted_at").eq("id",n.place_id).maybeSingle();if(place.data&&!place.data.deleted_at)return place.data.is_published?{kind:"place",placeId:place.data.id}:place.data.owner_id===viewer||place.data.contributor_id===viewer?{kind:"business"}:{kind:"unavailable"};}
  return {kind:"unavailable"};
});