import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { testCustomerLoginAllowed } from "./test-customer-access";
import { testCustomerLoginSchema, manageTestCustomerSchema } from "./test-customer";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { passwordRetryMinutes, testAuthFailure, testLoginCode } from "./test-login-errors";

export const loginTestCustomer = createServerFn({method:"POST"}).inputValidator(input=>testCustomerLoginSchema.parse(input)).handler(async({data})=>{
  setResponseHeader("Cache-Control","private, no-store");
  const {testCustomerRequest}=await import("./test-customer-request.server"),request=testCustomerRequest(process.env["VITE_PUBLIC_SITE_URL"]),{origin}=request;
  const allowed=testCustomerLoginAllowed({...request,publicUrl:process.env["VITE_PUBLIC_SITE_URL"]});
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(data.username));
  const loginKey=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
  const reservation=await supabaseAdmin.rpc("reserve_test_password_login",{_key:loginKey,_host:request.host,_permitted:allowed}),attempt=reservation.data?.[0];
  if(!allowed||!origin)throw new Error("TEST_LOGIN_REFUSED");
  if(reservation.error||!attempt){console.warn("Test customer sign-in unavailable",{stage:"reservation",host:request.host});throw new Error("TEST_LOGIN_UNAVAILABLE");}
  if(!attempt.admitted){
    const oldest=await supabaseAdmin.from("preview_test_login_attempts").select("created_at").eq("login_key",loginKey).eq("admitted",true).gt("created_at",new Date(Date.now()-600000).toISOString()).order("created_at").limit(1).maybeSingle();
    if(oldest.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
    throw new Error(`TEST_PASSWORD_LOCKED:${passwordRetryMinutes(oldest.data?.created_at??"")}`);
  }
  let stage="registry";
  try{
    const row=await supabaseAdmin.from("preview_test_accounts").select("slot").eq("login_username",data.username).maybeSingle();
    if(row.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
    if(!row.data)throw new Error("TEST_LOGIN_CREDENTIALS");
    const {verifiedTestCustomer,bindTestSession}=await import("./test-password.server");
    stage="identity";
    const customer=await verifiedTestCustomer(supabaseAdmin,row.data.slot);
    if(!customer.enabled)throw new Error("TEST_ACCOUNT_DISABLED");
    const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_PUBLISHABLE_KEY"];if(!url||!key)throw new Error("TEST_LOGIN_UNAVAILABLE");
    const {publicDatabase}=await import("./public-db.server"),isolated=publicDatabase(url,key);
    stage="password";
    const verified=await isolated.auth.signInWithPassword({email:customer.email,password:data.password});
    if(verified.error)throw new Error(testAuthFailure(verified.error));
    if(!verified.data.session)throw new Error("TEST_LOGIN_UNAVAILABLE");
    stage="lease";
    const session=await bindTestSession(supabaseAdmin,isolated,verified.data.session,row.data.slot,origin);
    const recorded=await supabaseAdmin.from("preview_test_login_attempts").update({outcome:"success"}).eq("id",attempt.attempt_id);
    if(recorded.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
    return session;
  }catch(error){
    const code=testLoginCode(error),credentialFailure=code==="TEST_LOGIN_CREDENTIALS";
    if(code==="TEST_LOGIN_UNAVAILABLE")console.warn("Test customer sign-in unavailable",{stage,host:request.host});
    await supabaseAdmin.from("preview_test_login_attempts").update(credentialFailure?{outcome:"failed"}:{outcome:"refused",admitted:false}).eq("id",attempt.attempt_id);
    throw new Error(code);
  }
});
export const getManagedTestCustomers=createServerFn({method:"GET"}).middleware([requireFounder]).handler(async()=>{
  setResponseHeader("Cache-Control","private, no-store");
  const {testCustomerRequest}=await import("./test-customer-request.server"),request=testCustomerRequest(process.env["VITE_PUBLIC_SITE_URL"]);
  const available=testCustomerLoginAllowed({...request,origin:new URL(request.requestUrl).origin,publicUrl:process.env["VITE_PUBLIC_SITE_URL"]});
  if(!available)return {available:false,accounts:[]};
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const rows=await supabaseAdmin.from("preview_test_accounts").select("slot,user_id,login_username,enabled").order("slot").limit(100);
  if(rows.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
  return {available:true,accounts:rows.data};
});
export const manageTestCustomer=createServerFn({method:"POST"}).middleware([requireFounder]).inputValidator(input=>manageTestCustomerSchema.parse(input)).handler(async({data,context})=>{
  setResponseHeader("Cache-Control","private, no-store");
  const {testCustomerRequest}=await import("./test-customer-request.server"),request=testCustomerRequest(process.env["VITE_PUBLIC_SITE_URL"]);
  if(!testCustomerLoginAllowed({...request,publicUrl:process.env["VITE_PUBLIC_SITE_URL"]}))throw new Error("TEST_LOGIN_REFUSED");
  const {requireAppLockVerification}=await import("./app-lock.server");await requireAppLockVerification(context,"admin");
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const {verifiedTestCustomer,createTestCustomer}=await import("./test-password.server");
  let slot:number;
  if(data.action==="create")slot=await createTestCustomer(supabaseAdmin,data.username,data.password);
  else{
    slot=data.slot;
    const target=await verifiedTestCustomer(supabaseAdmin,slot);
    if(target.user_id===context.userId)throw new Error("TEST_LOGIN_CREDENTIALS");
    if(data.action==="password"){
      const disabled=await supabaseAdmin.from("preview_test_accounts").update({enabled:false}).eq("slot",slot);
      if(disabled.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
      const revoked=await supabaseAdmin.from("preview_test_sessions").delete().eq("user_id",target.user_id);
      if(revoked.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
      const password=await supabaseAdmin.auth.admin.updateUserById(target.user_id,{password:data.password});
      if(password.error){
        await supabaseAdmin.from("preview_test_accounts").update({enabled:target.enabled}).eq("slot",slot);
        throw new Error(password.error.code==="weak_password"||/weak|pwned|leaked/i.test(password.error.message)?"TEST_PASSWORD_WEAK":"TEST_LOGIN_UNAVAILABLE");
      }
      const updated=await supabaseAdmin.from("preview_test_accounts").update({login_username:data.username,enabled:target.enabled}).eq("slot",slot);
      if(updated.error)throw new Error("TEST_USERNAME_UNAVAILABLE");
    }else{
      const updated=await supabaseAdmin.from("preview_test_accounts").update({enabled:data.enabled}).eq("slot",slot);
      if(updated.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
      if(!data.enabled){const revoked=await supabaseAdmin.from("preview_test_sessions").delete().eq("user_id",target.user_id);if(revoked.error)throw new Error("TEST_LOGIN_UNAVAILABLE");}
    }
  }
  const audit=await supabaseAdmin.from("admin_audit_logs").insert({actor_id:context.userId,action:`test_account_${data.action}`,entity_type:"test_accounts",details:{slot}});
  if(audit.error)throw new Error("Test account updated; audit recording unavailable");
  return {slot};
});
export const getTestCustomerState=createServerFn({method:"GET"}).middleware([requireActiveAccount]).handler(async({context})=>{
  const result=await context.supabase.rpc("account_is_test",{_user:context.userId});if(result.error)throw new Error("Test status unavailable");return {isTest:result.data===true};
});
export const resetTestCustomers=createServerFn({method:"POST"}).middleware([requireFounder]).handler(async({context})=>{
  const {testCustomerRequest}=await import("./test-customer-request.server"),request=testCustomerRequest(process.env["VITE_PUBLIC_SITE_URL"]);if(!testCustomerLoginAllowed({...request,publicUrl:process.env["VITE_PUBLIC_SITE_URL"]}))throw new Error("TEST_LOGIN_REFUSED");
  const {requireAppLockVerification}=await import("./app-lock.server");await requireAppLockVerification(context,"admin");
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const accounts=await supabaseAdmin.from("preview_test_accounts").select("user_id").not("user_id","is",null).limit(100);if(accounts.error)throw new Error("Test cleanup unavailable");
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