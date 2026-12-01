import {createServerFn} from "@tanstack/react-start";
import {z} from "zod";
import {requireActiveAccount} from "./account-middleware";
import {postSelect} from "./data.functions";
export const getCommunityMoment=createServerFn({method:"GET"}).inputValidator(input=>z.uuid().parse(input)).handler(async({data})=>{
  const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_PUBLISHABLE_KEY"];
  if(!url||!key)throw new Error("Moment unavailable");
  const {viewerDatabase}=await import("./public-db.server"),db=await viewerDatabase(url,key);
  const r=await db.from("posts").select(postSelect).eq("id",data).eq("status","published").eq("is_draft",false).eq("media_visibility","public").in("audience",["public","followers"]).maybeSingle();
  if(r.error||!r.data)return null;
  const allowed=await db.rpc("privacy_flow_readable",{p:r.data});
  if(allowed.error||allowed.data!==true)return null;
  const {signProfileMedia}=await import("./media.server");
  return {post:r.data,avatars:await signProfileMedia([{ownerId:r.data.user_id,path:r.data.profiles?.avatar_path},...r.data.comments.map(c=>({ownerId:c.user_id,path:c.profiles?.avatar_path}))])};
});
export const getOwnProfileMoment=createServerFn({method:"GET"}).middleware([requireActiveAccount]).inputValidator(input=>z.uuid().parse(input)).handler(async({data,context})=>{
  const r=await context.supabase.from("posts").select(postSelect).eq("id",data).eq("user_id",context.userId).maybeSingle();
  if(r.error||!r.data)return null;
  const {signProfileMedia}=await import("./media.server");
  return {post:r.data,avatars:await signProfileMedia([{ownerId:r.data.user_id,path:r.data.profiles?.avatar_path},...r.data.comments.map(c=>({ownerId:c.user_id,path:c.profiles?.avatar_path}))])};
});
