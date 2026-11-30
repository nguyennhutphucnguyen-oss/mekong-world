import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
export const getMyReusePreferences = createServerFn({method:"GET"}).middleware([requireActiveAccount]).handler(async({context})=>{
 const r=await context.supabase.from("member_reuse_preferences").select("allow_flow,allow_cover,allow_download").eq("user_id",context.userId).maybeSingle();
 if(r.error)throw new Error("Reuse preferences unavailable");return r.data??{allow_flow:true,allow_cover:true,allow_download:true};
});
export const saveMyReusePreferences = createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({allow_flow:z.boolean(),allow_cover:z.boolean(),allow_download:z.boolean()}).strict().parse(i)).handler(async({data,context})=>{
 const r=await context.supabase.from("member_reuse_preferences").upsert({user_id:context.userId,...data,updated_at:new Date().toISOString()});if(r.error)throw new Error("Reuse preferences could not be saved");return true;
});