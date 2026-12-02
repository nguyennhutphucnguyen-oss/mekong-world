import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { DEFAULT_CONTENT_PRIVACY, privacySchema } from "./content-privacy";
export const getContentPrivacy = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
 const r = await context.supabase.from("member_reuse_preferences").select("audience,comments_policy,sharing_policy,tagging_policy").eq("user_id",context.userId).maybeSingle();
 if(r.error) throw new Error("Privacy settings unavailable"); return privacySchema.parse(r.data ?? DEFAULT_CONTENT_PRIVACY);
});
export const saveContentPrivacy = createServerFn({ method:"POST" }).middleware([requireActiveAccount]).inputValidator(i=>privacySchema.parse(i)).handler(async({data,context})=>{
 const r=await context.supabase.from("member_reuse_preferences").upsert({user_id:context.userId,...data,updated_at:new Date().toISOString()});
 if(r.error)throw new Error("Privacy settings could not be saved");return true;
});
export const getBlockedMembers=createServerFn({method:"GET"}).middleware([requireActiveAccount]).handler(async({context})=>{
 const r=await context.supabase.from("member_blocks").select("blocked_id,profiles!member_blocks_blocked_id_fkey(username,handle:public_handle)").eq("user_id",context.userId).order("created_at",{ascending:false}).limit(100);
 if(r.error)throw new Error("Blocked members unavailable");return r.data;
});
export const setMemberBlocked=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({id:z.uuid(),blocked:z.boolean()}).strict().parse(i)).handler(async({data,context})=>{
 if(data.id===context.userId)throw new Error("You cannot block yourself");
 const r=data.blocked?await context.supabase.from("member_blocks").upsert({user_id:context.userId,blocked_id:data.id}):await context.supabase.from("member_blocks").delete().eq("user_id",context.userId).eq("blocked_id",data.id);
 if(r.error)throw new Error("Block setting could not be saved");return true;
});
