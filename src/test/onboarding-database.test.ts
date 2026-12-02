// @vitest-environment node
import {beforeAll,afterAll,beforeEach,describe,it,expect} from "vitest";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/integrations/supabase/types";
import {createTestCustomer,bindTestSession} from "@/lib/mekong/test-password.server";

describe.skipIf(process.env["MEKONG_DB_TESTS"]!=="1")("isolated onboarding database rules",()=>{
  let admin:SupabaseClient<Database>,member:SupabaseClient<Database>,id="",slot=0;
  const input={_name:"Khách kiểm tra",_country:"VN",_language:"vi",_accepted:true};
  beforeAll(async()=>{
    const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_SERVICE_ROLE_KEY"],pub=process.env["SUPABASE_PUBLISHABLE_KEY"];
    if(!url||!key||!pub)throw new Error("Local database test configuration required");
    admin=createClient<Database>(url,key,{auth:{persistSession:false}});
    member=createClient<Database>(url,pub,{auth:{persistSession:false}});
    const username=`onboardtest${Date.now()}`,password=`Mk-${crypto.randomUUID()}-Z9`;
    slot=await createTestCustomer(admin,username,password);
    const account=await admin.from("preview_test_accounts").select("user_id").eq("slot",slot).single();
    if(!account.data?.user_id)throw new Error("Isolated test account missing");
    id=account.data.user_id;
    const login=await member.auth.signInWithPassword({email:`${username}@test.mekongworld.invalid`,password});
    if(!login.data.session)throw new Error("Isolated sign-in failed");
    await bindTestSession(admin,member,login.data.session,slot,"http://localhost:8080");
  },30000);
  beforeEach(async()=>{
    expect((await admin.from("profiles").update({onboarding_required:true,onboarding_completed_at:null,onboarding_consent_at:null,is_test:true}).eq("id",id)).error).toBeNull();
    expect((await admin.from("preview_test_accounts").update({enabled:true}).eq("slot",slot)).error).toBeNull();
    expect((await admin.from("preview_test_sessions").update({expires_at:new Date(Date.now()+1800000).toISOString()}).eq("user_id",id)).error).toBeNull();
  });
  afterAll(async()=>{
    if(!id)return;
    await admin.from("preview_test_sessions").delete().eq("user_id",id);
    await admin.from("preview_test_accounts").update({user_id:null,login_username:null,enabled:false}).eq("slot",slot).eq("user_id",id);
    await admin.auth.admin.deleteUser(id);
  });
  it("completes a leased test customer without a fabricated Pi identity and records explicit consent",async()=>{
    expect((await member.rpc("complete_member_onboarding",input)).error).toBeNull();
    const saved=await member.from("profiles").select("username,country_code,language,onboarding_required,onboarding_completed_at,onboarding_consent_at").eq("id",id).single();
    expect(saved.data).toMatchObject({username:"Khách kiểm tra",country_code:"VN",language:"vi",onboarding_required:false});
    expect(saved.data?.onboarding_completed_at).toBeTruthy();
    expect(saved.data?.onboarding_consent_at).toBe(saved.data?.onboarding_completed_at);
    expect((await member.rpc("complete_member_onboarding",input)).data).toMatchObject({already_completed:true});
  });
  it("rejects missing consent without marking the profile complete",async()=>{
    expect((await member.rpc("complete_member_onboarding",{...input,_accepted:false})).error?.message).toBe("Valid name, country, language and consent required");
    expect((await member.from("profiles").select("onboarding_completed_at").eq("id",id).single()).data?.onboarding_completed_at).toBeNull();
  });
  it("does not bypass verified Pi identity for a non-test profile",async()=>{
    const url=process.env["SUPABASE_URL"],pub=process.env["SUPABASE_PUBLISHABLE_KEY"];
    if(!url||!pub)throw new Error("Local test configuration missing");
    const email=`identitycheck${Date.now()}@test.mekongworld.invalid`,password=`Mk-${crypto.randomUUID()}-Z9`;
    const created=await admin.auth.admin.createUser({email,password,email_confirm:true});
    if(!created.data.user)throw new Error("Isolated identity test creation failed");
    try {
      const realMember=createClient<Database>(url,pub,{auth:{persistSession:false}});
      expect((await realMember.auth.signInWithPassword({email,password})).error).toBeNull();
      expect((await realMember.rpc("complete_member_onboarding",input)).error?.message).toBe("Verified Pi identity required");
    } finally { await admin.auth.admin.deleteUser(created.data.user.id); }
  },20000);
  it("rejects an expired test session",async()=>{
    expect((await admin.from("preview_test_sessions").update({expires_at:new Date(Date.now()-1000).toISOString()}).eq("user_id",id)).error).toBeNull();
    expect((await member.rpc("complete_member_onboarding",input)).error?.message).toBe("Active member required");
  });
  it("rejects a disabled test slot",async()=>{
    expect((await admin.from("preview_test_accounts").update({enabled:false}).eq("slot",slot)).error).toBeNull();
    expect((await member.rpc("complete_member_onboarding",input)).error?.message).toBe("Active member required");
  });
});