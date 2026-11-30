import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { POLICY_VERSION } from "./policies";
export const getMyPolicyAcknowledgements=createServerFn({method:"GET"}).middleware([requireActiveAccount]).handler(async({context})=>{
 const r=await context.supabase.from("policy_acknowledgements").select("version,acknowledged_at").eq("user_id",context.userId).order("acknowledged_at",{ascending:false}).limit(20);if(r.error)throw new Error("Policy history unavailable");return r.data;
});
export const acknowledgePolicy=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.literal(POLICY_VERSION).parse(i)).handler(async({data,context})=>{
 const r=await context.supabase.rpc("acknowledge_policy",{_version:data});if(r.error)throw new Error("Acknowledgement could not be saved");return true;
});