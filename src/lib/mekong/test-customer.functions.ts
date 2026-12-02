import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getRequestUrl, setResponseHeader } from "@tanstack/react-start/server";
import { developerLoginAllowed } from "./developer-login";
import { testCustomerLoginSchema, testCustomerSlot } from "./test-customer";
import { requireActiveAccount, requireFounder } from "./account-middleware";

export const loginTestCustomer = createServerFn({method:"POST"}).inputValidator(input=>testCustomerLoginSchema.parse(input)).handler(async({data})=>{
  setResponseHeader("Cache-Control","private, no-store");
  const requestUrl=getRequestUrl().toString(),origin=getRequestHeader("origin");
  const allowed=developerLoginAllowed({enabled:process.env["DEV_LOGIN_ENABLED"],configured:!!process.env["DEV_LOGIN_CODE"],requestUrl,origin,publicUrl:process.env["VITE_PUBLIC_SITE_URL"],piBrowser:/PiBrowser|Pi Browser/i.test(getRequestHeader("user-agent")??"")});
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const reservation=await supabaseAdmin.rpc("reserve_dev_login",{_host:new URL(requestUrl).hostname,_permitted:allowed}),attempt=reservation.data?.[0];
  if(reservation.error||!attempt?.admitted||!allowed||!origin)throw new Error("Temporary customer login unavailable or locked");
  try {
    const {constantTimeCodeMatches,issueDeveloperOwnerSession}=await import("./developer-login.server");const code=process.env["DEV_LOGIN_CODE"];
    if(!code||!await constantTimeCodeMatches(data.code,code))throw new Error("Code verification failed");
    const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_PUBLISHABLE_KEY"];if(!url||!key)throw new Error("Temporary login unavailable");
    const {publicDatabase}=await import("./public-db.server"),isolated=publicDatabase(url,key);
    const result=data.target==="owner"?await issueDeveloperOwnerSession(supabaseAdmin,isolated):await (await import("./test-customer.server")).issueTestCustomerSession(supabaseAdmin,isolated,testCustomerSlot(data.target),origin);
    await supabaseAdmin.from("dev_login_attempts").update({outcome:"success",user_id:result.user_id}).eq("id",attempt.attempt_id);
    return {access_token:result.access_token,refresh_token:result.refresh_token};
  } catch {await supabaseAdmin.from("dev_login_attempts").update({outcome:"failed"}).eq("id",attempt.attempt_id);throw new Error("Temporary login unavailable or verification failed");}
});
export const getTestCustomerState=createServerFn({method:"GET"}).middleware([requireActiveAccount]).handler(async({context})=>{
  const result=await context.supabase.rpc("account_is_test",{_user:context.userId});if(result.error)throw new Error("Test status unavailable");return {isTest:result.data===true};
});
export const resetTestCustomers=createServerFn({method:"POST"}).middleware([requireFounder]).handler(async({context})=>{
  const requestUrl=getRequestUrl().toString();if(!developerLoginAllowed({enabled:process.env["DEV_LOGIN_ENABLED"],configured:!!process.env["DEV_LOGIN_CODE"],requestUrl,origin:getRequestHeader("origin"),publicUrl:process.env["VITE_PUBLIC_SITE_URL"],piBrowser:false}))throw new Error("Preview only");
  const {requireAppLockVerification}=await import("./app-lock.server");await requireAppLockVerification(context,"admin");
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const accounts=await supabaseAdmin.from("preview_test_accounts").select("user_id").not("user_id","is",null).limit(2);if(accounts.error)throw new Error("Test cleanup unavailable");
  const result=await context.supabase.rpc("reset_preview_test_content");if(result.error)throw new Error("Test cleanup stopped; no real content was removed");
  for(const account of accounts.data){if(!account.user_id)continue;for(const bucket of ["community-media","profile-media","place-media"]){
    for(let batch=0;batch<100;batch++){
      const files=await supabaseAdmin.storage.from(bucket).list(account.user_id,{limit:100,sortBy:{column:"name",order:"asc"}});if(files.error)throw new Error("Test records cleared; retry cleanup to remove remaining test files");
      const paths=files.data.filter(file=>file.id&&!file.name.includes("/")&&!file.name.includes("..")).map(file=>`${account.user_id}/${file.name}`);if(!paths.length)break;
      const removed=await supabaseAdmin.storage.from(bucket).remove(paths);if(removed.error)throw new Error("Test records cleared; retry cleanup to remove remaining test files");
    }
  }}
  return result.data;
});