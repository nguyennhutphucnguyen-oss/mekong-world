import { describe,it,expect,vi,beforeEach } from "vitest";
import { webcrypto } from "node:crypto";
const db=vi.hoisted(()=>({result:{data:null as unknown},filters:[] as [string,unknown][],table:""}));
vi.mock("@/lib/mekong/public-db.server",()=>({publicDatabase:()=>({from:(table:string)=>{db.table=table;const chain={select:()=>chain,eq:(k:string,v:unknown)=>{db.filters.push([k,v]);return chain;},is:(k:string,v:unknown)=>{db.filters.push([k,v]);return chain;},gte:()=>chain,gt:()=>chain,maybeSingle:async()=>db.result};return chain;}})}));
import { publicTranslationSource } from "@/lib/mekong/translation-content.server";
const id="00000000-0000-4000-8000-000000000001";
describe("public translation authorization",()=>{
 beforeEach(()=>{db.result={data:null};db.filters=[];vi.stubGlobal("crypto",webcrypto);});
 it("rejects hidden or inaccessible records before any cache access",async()=>{await expect(publicTranslationSource({kind:"post",id,target:"ar"},"https://example.test","key")).rejects.toThrow("Public content unavailable");expect(db.filters).toContainEqual(["status","published"]);expect(db.filters).toContainEqual(["is_draft",false]);});
 it("does not translate a comment under an unpublished post",async()=>{db.result={data:{body:"Private comment",posts:{status:"hidden",is_draft:false}}};await expect(publicTranslationSource({kind:"comment",id,target:"vi"},"https://example.test","key")).rejects.toThrow();});
 it("invalidates cache identity when original content changes",async()=>{db.result={data:{body:"Original text"}};const first=await publicTranslationSource({kind:"post",id,target:"vi"},"https://example.test","key");db.result={data:{body:"Updated text"}};const second=await publicTranslationSource({kind:"post",id,target:"vi"},"https://example.test","key");expect(first.key).not.toBe(second.key);expect(first.key).toHaveLength(64);});
 it("excludes hidden and trashed business profiles",async()=>{db.result={data:{description:"Public place"}};await publicTranslationSource({kind:"place",id,target:"vi"},"https://example.test","key");expect(db.filters).toContainEqual(["is_published",true]);expect(db.filters).toContainEqual(["deleted_at",null]);});
});
