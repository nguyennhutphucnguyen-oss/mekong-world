import {describe,it,expect,vi} from "vitest";
import type {SupabaseClient,Session} from "@supabase/supabase-js";
import type {Database} from "@/integrations/supabase/types";
import {verifiedTestCustomer,bindTestSession} from "@/lib/mekong/test-password.server";
function fixture(options:{roles?:string[];isTest?:boolean;pi?:boolean;suspended?:boolean;enabled?:boolean}={}){
  const result=(table:string)=>({data:table==="preview_test_accounts"?{slot:1,user_id:"test-user",is_test:true,enabled:options.enabled??true,login_username:"khachthu1"}:table==="user_roles"?(options.roles??["user"]).map(role=>({role})):table==="profiles"?{is_test:options.isTest??true,account_type:"personal"}:table==="account_controls"?{suspended:options.suspended??false}:options.pi?{user_id:"test-user"}:null,error:null});
  const admin={from:vi.fn((table:string)=>{const builder={select:vi.fn(()=>builder),eq:vi.fn(()=>builder),single:vi.fn(async()=>result(table)),maybeSingle:vi.fn(async()=>result(table)),limit:vi.fn(async()=>result(table))};return builder;}),auth:{admin:{getUserById:vi.fn(async()=>({data:{user:{id:"test-user",email:"internal@test.invalid"}},error:null}))}}};
  return admin as unknown as SupabaseClient<Database>;
}
describe("password sign-in customer isolation",()=>{
  it("accepts only a registry-backed ordinary test customer",async()=>{expect((await verifiedTestCustomer(fixture(),1)).user_id).toBe("test-user");});
  it.each(["owner","admin"])("refuses %s accounts through the customer form",async role=>{await expect(verifiedTestCustomer(fixture({roles:[role]}),1)).rejects.toThrow("TEST_LOGIN_CREDENTIALS");});
  it("refuses real member profiles",async()=>{await expect(verifiedTestCustomer(fixture({isTest:false}),1)).rejects.toThrow("TEST_LOGIN_CREDENTIALS");});
  it("refuses Pi-linked identities",async()=>{await expect(verifiedTestCustomer(fixture({pi:true}),1)).rejects.toThrow("TEST_LOGIN_CREDENTIALS");});
  it("refuses suspended test customers",async()=>{await expect(verifiedTestCustomer(fixture({suspended:true}),1)).rejects.toThrow("TEST_LOGIN_CREDENTIALS");});
  it("refuses a founder-disabled account before binding a session",async()=>{
    const isolated={rpc:vi.fn()} as unknown as SupabaseClient<Database>;
    const session={user:{id:"test-user"}} as Session;
    await expect(bindTestSession(fixture({enabled:false}),isolated,session,1,"https://mekong-mosaic-guide.lovable.app")).rejects.toThrow("TEST_LOGIN_CREDENTIALS");
    expect(isolated.rpc).not.toHaveBeenCalled();
  });
});