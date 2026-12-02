import type { SupabaseClient,Session } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { TEST_SESSION_MINUTES } from "./test-customer";

/** Registry, profile and roles must independently identify an isolated customer. */
export async function verifiedTestCustomer(admin:SupabaseClient<Database>,slot:number){
  const row=await admin.from("preview_test_accounts").select("slot,user_id,is_test,enabled,login_username").eq("slot",slot).single();
  if(row.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
  if(!row.data.user_id||!row.data.is_test)throw new Error("TEST_LOGIN_CREDENTIALS");
  const id=row.data.user_id;
  const [roles,profile,control,pi,record]=await Promise.all([
    admin.from("user_roles").select("role").eq("user_id",id).limit(10),
    admin.from("profiles").select("is_test,account_type").eq("id",id).single(),
    admin.from("account_controls").select("suspended").eq("user_id",id).maybeSingle(),
    admin.from("pi_identity_links").select("user_id").eq("user_id",id).maybeSingle(),
    admin.auth.admin.getUserById(id),
  ]);
  if(roles.error||profile.error||control.error||pi.error||record.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
  if(!roles.data.length||roles.data.some(r=>r.role!=="user")||!profile.data.is_test||control.data?.suspended||pi.data||!record.data.user?.email)throw new Error("TEST_LOGIN_CREDENTIALS");
  return {...row.data,user_id:id,email:record.data.user.email};
}
export async function bindTestSession(admin:SupabaseClient<Database>,isolated:SupabaseClient<Database>,session:Session,slot:number,origin:string){
  const customer=await verifiedTestCustomer(admin,slot);
  if(!customer.enabled)throw new Error("TEST_ACCOUNT_DISABLED");
  if(session.user.id!==customer.user_id)throw new Error("TEST_LOGIN_CREDENTIALS");
  const binding=await isolated.rpc("current_mekong_session_id");
  if(binding.error||!binding.data)throw new Error("TEST_LOGIN_UNAVAILABLE");
  const lease=await admin.from("preview_test_sessions").upsert({session_id:binding.data,user_id:customer.user_id,origin,expires_at:new Date(Date.now()+TEST_SESSION_MINUTES*60000).toISOString()});
  if(lease.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
  return {access_token:session.access_token,refresh_token:session.refresh_token};
}
export async function createTestCustomer(admin:SupabaseClient<Database>,username:string,password:string){
  const duplicate=await admin.from("preview_test_accounts").select("slot").eq("login_username",username).maybeSingle();
  if(duplicate.error||duplicate.data)throw new Error("TEST_USERNAME_UNAVAILABLE");
  const token=crypto.randomUUID(),now=new Date().toISOString();
  const empty=await admin.from("preview_test_accounts").select("slot").is("user_id",null).or(`lease_until.is.null,lease_until.lt.${now}`).order("slot").limit(1);
  if(empty.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
  let slot=empty.data[0]?.slot;
  if(slot===undefined){
    const last=await admin.from("preview_test_accounts").select("slot").order("slot",{ascending:false}).limit(1);
    slot=(last.data?.[0]?.slot??0)+1;
    if(last.error||slot>32767)throw new Error("TEST_LOGIN_UNAVAILABLE");
    const added=await admin.from("preview_test_accounts").insert({slot});
    if(added.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
  }
  const reservation=await admin.from("preview_test_accounts").update({lease_token:token,lease_until:new Date(Date.now()+120000).toISOString()}).eq("slot",slot).is("user_id",null).or(`lease_until.is.null,lease_until.lt.${now}`).select("slot").maybeSingle();
  if(reservation.error||!reservation.data)throw new Error("TEST_LOGIN_UNAVAILABLE");
  let userId:string|null=null;
  try{
    const created=await admin.auth.admin.createUser({email:`${username}@test.mekongworld.invalid`,password,email_confirm:true,user_metadata:{username:`Khách thử ${slot}`},app_metadata:{preview_test:true}});
    if(created.error||!created.data.user)throw new Error(created.error&&(created.error.code==="weak_password"||/weak|pwned|leaked/i.test(created.error.message))?"TEST_PASSWORD_WEAK":"TEST_USERNAME_UNAVAILABLE");
    userId=created.data.user.id;
    const assignment=await admin.from("preview_test_accounts").update({user_id:userId,login_username:username,enabled:false}).eq("slot",slot).eq("lease_token",token).is("user_id",null).select("slot").single();
    if(assignment.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
    const profile=await admin.from("profiles").update({username:`Khách thử ${slot}`,handle:`test_customer_${slot}`,country:"VN",country_code:"VN",language:"vi",account_type:"personal",avatar_path:null,is_test:true}).eq("id",userId);
    const role=await admin.from("user_roles").upsert({user_id:userId,role:"user"},{onConflict:"user_id,role"});
    if(profile.error||role.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
    await verifiedTestCustomer(admin,slot);
    const ready=await admin.from("preview_test_accounts").update({enabled:true,lease_token:null,lease_until:null}).eq("slot",slot).eq("lease_token",token);
    if(ready.error)throw new Error("TEST_LOGIN_UNAVAILABLE");
    return slot;
  }catch(error){
    await admin.from("preview_test_accounts").update({user_id:null,login_username:null,enabled:false,lease_token:null,lease_until:null}).eq("slot",slot).eq("lease_token",token);
    if(userId)await admin.auth.admin.deleteUser(userId);
    throw error;
  }
}