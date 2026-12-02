// @vitest-environment node
import {beforeAll,afterAll,describe,it,expect} from "vitest";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/integrations/supabase/types";
import {createPiSignInSession} from "@/lib/mekong/pi-signin.server";
describe.skipIf(process.env["MEKONG_DB_TESTS"]!=="1")("verified Pi username real database boundaries",()=>{
 let admin:SupabaseClient<Database>,member:SupabaseClient<Database>,id="",legacy="";
 const uid=`test_username_${crypto.randomUUID()}`,name=`TestPi${Date.now()}`;
 const request=(username:string):typeof fetch=>async()=>Response.json({uid,username,credentials:{scopes:["username","payments"],valid_until:{timestamp:Date.now()/1000+3600,iso8601:new Date(Date.now()+3600000).toISOString()}}});
 beforeAll(async()=>{
  const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_SERVICE_ROLE_KEY"],pub=process.env["SUPABASE_PUBLISHABLE_KEY"];
  if(!url||!key||!pub)throw new Error("Database test configuration missing");
  admin=createClient<Database>(url,key,{auth:{persistSession:false}});member=createClient<Database>(url,pub,{auth:{persistSession:false}});
  const session=await createPiSignInSession("isolated-test-token",admin,member,request(name));
  expect((await member.auth.setSession(session)).error).toBeNull();
  const user=await member.auth.getUser();id=user.data.user?.id??"";expect(id).not.toBe("");
  const profile=await admin.from("profiles").select("handle").eq("id",id).single();legacy=profile.data?.handle??"";
  await admin.from("profiles").update({is_test:true}).eq("id",id);
 },30000);
 afterAll(async()=>{if(id)expect((await admin.auth.admin.deleteUser(id)).error).toBeNull();});
 it("saves the exact server-verified Pi username on first login",async()=>expect((await member.from("profiles").select("public_handle,pi_username").eq("id",id).single()).data).toEqual({public_handle:name,pi_username:name}));
 it("blocks direct client Pi-name spoofing",async()=>expect((await member.from("profiles").update({pi_username:"SomeoneElse"}).eq("id",id)).error?.message).toBe("Pi username is managed by the verified Pi account"));
 it("blocks direct client legacy handle replacement",async()=>expect((await member.from("profiles").update({handle:"someone_else"}).eq("id",id)).error?.message).toBe("Pi username is read-only"));
 it("allows editing the display name",async()=>{expect((await member.from("profiles").update({username:"Tên hiển thị riêng"}).eq("id",id)).error).toBeNull();expect((await member.from("profiles").select("username,public_handle").eq("id",id).single()).data).toEqual({username:"Tên hiển thị riêng",public_handle:name});});
 it("updates changed Pi names on repeat login without replacing display name or deleting legacy data",async()=>{
  await createPiSignInSession("isolated-test-token",admin,member,request(`${name}New`));
  expect((await admin.from("profiles").select("username,handle,public_handle,pi_username").eq("id",id).single()).data).toEqual({username:"Tên hiển thị riêng",handle:legacy,public_handle:`${name}New`,pi_username:`${name}New`});
 },30000);
});