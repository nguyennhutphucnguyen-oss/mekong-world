// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { createTestCustomer, verifiedTestCustomer, bindTestSession } from "@/lib/mekong/test-password.server";
import { publicDatabase } from "@/lib/mekong/public-db.server";

describe.skipIf(process.env["MEKONG_DB_TESTS"]!=="1")("isolated comment notification delivery",()=>{
 let admin:SupabaseClient<Database>,post="",root="";
 const accounts:{id:string;slot:number;client:SupabaseClient<Database>}[]=[];
 const account=(index:number)=>{const a=accounts[index];if(!a)throw new Error("Fixture account missing");return a;};
 beforeAll(async()=>{
  const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_SERVICE_ROLE_KEY"],pub=process.env["SUPABASE_PUBLISHABLE_KEY"];
  if(!url||!key||!pub)throw new Error("Database test configuration missing");
  admin=createClient<Database>(url,key,{auth:{persistSession:false}});
  for(let i=0;i<3;i++){
   const username=`notifcheck${Date.now()}${i}`,password=`Mk-${crypto.randomUUID()}-Z9`,slot=await createTestCustomer(admin,username,password),registered=await verifiedTestCustomer(admin,slot),client=publicDatabase(url,pub);
   accounts.push({id:registered.user_id,slot,client});
   const signed=await client.auth.signInWithPassword({email:registered.email,password});if(!signed.data.session)throw new Error("Fixture sign-in failed");
   await bindTestSession(admin,client,signed.data.session,slot,"http://localhost:8080");
  }
  const p=await admin.from("posts").insert({user_id:account(0).id,is_share:true,body:"Isolated notification checks",language:"en",is_test:true,status:"published",moderation_decision:"manual",reward_eligible:false,audience:"public",media_visibility:"public"}).select("id").single();
  if(!p.data)throw new Error("Fixture post missing");post=p.data.id;
  root=await comment(account(0).id,null);
 },60000);
 beforeEach(async()=>{
  expect((await admin.from("notifications").delete().in("user_id",accounts.map(a=>a.id))).error).toBeNull();
  expect((await admin.from("notification_preferences").delete().in("user_id",accounts.map(a=>a.id))).error).toBeNull();
 },30000);
 afterAll(async()=>{
  if(post)await admin.from("posts").delete().eq("id",post).eq("user_id",account(0).id);
  for(const a of accounts){await admin.from("preview_test_sessions").delete().eq("user_id",a.id);await admin.from("preview_test_accounts").update({user_id:null,login_username:null,enabled:false}).eq("slot",a.slot).eq("user_id",a.id);await admin.auth.admin.deleteUser(a.id);}
 },60000);
 async function comment(user:string,parent_id:string|null,body="Isolated safe comment"){
  const r=await admin.from("comments").insert({post_id:post,user_id:user,parent_id,body,status:"published",moderation_decision:"manual",metric_eligible:false}).select("id").single();
  if(!r.data)throw new Error("Fixture comment missing");return r.data.id;
 }
 it("notifies the exact parent author and post author, never the actor",async()=>{
  const reply=await comment(account(1).id,root),newRoot=await comment(account(1).id,null);
  const rows=await account(0).client.from("notifications").select("type,post_id,comment_id,read_at").eq("user_id",account(0).id);
  expect(rows.error).toBeNull();expect(rows.data?.some(n=>n.type==="reply"&&n.comment_id===reply&&n.post_id===post&&n.read_at===null)).toBe(true);
  expect(rows.data?.some(n=>n.type==="comment"&&n.comment_id===newRoot)).toBe(true);
  const self=await account(1).client.from("notifications").select("id").eq("user_id",account(1).id);expect(self.data).toEqual([]);
 },30000);
 it("groups distinct comment likers and ignores repeated identical reactions",async()=>{
  for(const a of [account(1),account(2),account(1)])expect((await a.client.from("comment_reactions").upsert({comment_id:root,user_id:a.id,reaction:"❤️"})).error).toBeNull();
  const rows=await account(0).client.from("notifications").select("type,actor_count,comment_id,post_id").eq("user_id",account(0).id).eq("type","reaction");
  expect(rows.data).toHaveLength(1);expect(rows.data?.[0]).toMatchObject({actor_count:2,comment_id:root,post_id:post});
 },30000);
 it("honors muted reply, comment and reaction settings",async()=>{
  expect((await account(0).client.from("notification_preferences").upsert({user_id:account(0).id,muted_types:["reply","comment","reaction"]})).error).toBeNull();
  await comment(account(1).id,root);await comment(account(1).id,null);
  expect((await account(1).client.from("comment_reactions").upsert({comment_id:root,user_id:account(1).id,reaction:"😍"})).error).toBeNull();
  expect((await account(0).client.from("notifications").select("id").eq("user_id",account(0).id)).data).toEqual([]);
 },30000);
 it("binds cross-account mentions to parent user id, skips self/root tags and avoids duplicate alerts",async()=>{
  const profile=await admin.from("profiles").select("public_handle").eq("id",account(0).id).single();if(!profile.data)throw new Error("Parent profile missing");
  const reply=await comment(account(1).id,root,`@${profile.data.public_handle} Thank you`);
  const rows=await admin.from("comments").select("reply_mention_user_id").eq("id",reply).single();expect(rows.data?.reply_mention_user_id).toBe(account(0).id);
  const self=await comment(account(0).id,root),direct=await comment(account(1).id,null);
  expect((await admin.from("comments").select("reply_mention_user_id").eq("id",self).single()).data?.reply_mention_user_id).toBeNull();
  expect((await admin.from("comments").select("reply_mention_user_id").eq("id",direct).single()).data?.reply_mention_user_id).toBeNull();
  const notices=await account(0).client.from("notifications").select("type").eq("user_id",account(0).id).eq("comment_id",reply);expect(notices.data).toEqual([{type:"reply"}]);
 },30000);
 it("restricts reading/marking to the recipient and rejects client-created notifications",async()=>{
  await comment(account(1).id,root);
  const own=await account(0).client.from("notifications").select("id").eq("user_id",account(0).id).single();if(!own.data)throw new Error("Recipient notification missing");
  expect((await account(1).client.from("notifications").select("id").eq("user_id",account(0).id)).data).toEqual([]);
  expect((await account(1).client.from("notifications").update({read_at:new Date().toISOString()}).eq("id",own.data.id).select("id")).data).toEqual([]);
  expect((await account(1).client.from("notifications").insert({user_id:account(0).id,actor_id:account(1).id,type:"reply",group_key:"forged"})).error).not.toBeNull();
  expect((await account(0).client.from("notifications").update({read_at:new Date().toISOString()}).eq("id",own.data.id)).error).toBeNull();
  expect((await account(0).client.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",account(0).id).is("read_at",null)).count).toBe(0);
 });
});