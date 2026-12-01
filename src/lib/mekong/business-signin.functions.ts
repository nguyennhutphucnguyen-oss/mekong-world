import { createServerFn } from "@tanstack/react-start";
import { requireActiveAccount } from "./account-middleware";
/** Never trust an OAuth query flag or editable metadata to classify an account. */
export const completeBusinessGoogleSignIn=createServerFn({method:"POST"}).middleware([requireActiveAccount]).handler(async({context})=>{
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const verified=await supabaseAdmin.auth.admin.getUserById(context.userId);
 if(verified.error||!verified.data.user?.identities?.some(i=>i.provider==="google"))throw new Error("Verified Google business sign-in required");
 const founder=await context.supabase.rpc("is_founder");
 if(founder.data===true)return {business:false};
 const r=await supabaseAdmin.from("profiles").update({account_type:"business"}).eq("id",context.userId);
 if(r.error)throw new Error("Business profile could not be completed");return {business:true};
});
