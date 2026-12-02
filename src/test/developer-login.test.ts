import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { developerHostAllowed, developerLoginAllowed, developerBrowserRequestUrl } from "@/lib/mekong/developer-login";
import { constantTimeCodeMatches, issueDeveloperOwnerSession } from "@/lib/mekong/developer-login.server";
const base = {enabled:"true",configured:true,requestUrl:"https://id-preview--project.lovable.app/welcome",origin:"https://id-preview--project.lovable.app",piBrowser:false};
function fixture(options: {multiple?:boolean;linked?:boolean;suspended?:boolean;otherSession?:boolean} = {}) {
  const owner={id:"verified-owner",email:"owner@example.test"};
  const admin={from:vi.fn((table:string)=>({select:vi.fn(()=>({eq:vi.fn(()=>({limit:vi.fn(async()=>({data:options.multiple?[{user_id:owner.id},{user_id:"other"}]:[{user_id:owner.id}],error:null})),maybeSingle:vi.fn(async()=>({data:table==="pi_identity_links"?(options.linked===false?null:{pi_uid:"verified-pi"}):{suspended:options.suspended??false},error:null}))}))}))})),auth:{admin:{getUserById:vi.fn(async()=>({data:{user:owner},error:null})),generateLink:vi.fn(async()=>({data:{user:owner,properties:{hashed_token:"mock-internal-token"}},error:null})),createUser:vi.fn()}}};
  const isolated={auth:{verifyOtp:vi.fn(async()=>({error:null,data:{session:{user:{id:options.otherSession?"other":owner.id},access_token:"mock-access",refresh_token:"mock-refresh"}}}))}};
  return {admin,isolated};
}
describe("preview-only developer access",()=>{
  it("refuses the public origin even when enabled",()=>expect(developerLoginAllowed({...base,requestUrl:"https://mekong-mosaic-guide.lovable.app/welcome",origin:"https://mekong-mosaic-guide.lovable.app"})).toBe(false));
  it("refuses a configured public domain even when it looks like preview",()=>expect(developerLoginAllowed({...base,publicUrl:base.origin})).toBe(false));
  it("refuses disabled and missing secret settings",()=>{expect(developerLoginAllowed({...base,enabled:"false"})).toBe(false);expect(developerLoginAllowed({...base,configured:false})).toBe(false);});
  it("refuses origin spoofing and Pi Browser",()=>{expect(developerLoginAllowed({...base,origin:"https://other.example"})).toBe(false);expect(developerLoginAllowed({...base,piBrowser:true})).toBe(false);});
  it("resolves same-origin preview browser traffic only on the loopback transport",()=>{
    const request={requestUrl:"http://localhost:8080/_serverFn/test",origin:base.origin,referer:base.origin+"/auth",fetchSite:"same-origin"};
    expect(developerBrowserRequestUrl(request)).toBe(base.origin+"/_serverFn/test");
    expect(developerBrowserRequestUrl({...request,requestUrl:"https://mekong-mosaic-guide.lovable.app/_serverFn/test"})).toBe("https://mekong-mosaic-guide.lovable.app/_serverFn/test");
    expect(developerBrowserRequestUrl({...request,fetchSite:"cross-site"})).toBe(request.requestUrl);
    expect(developerBrowserRequestUrl({...request,referer:"https://evil.example/auth"})).toBe(request.requestUrl);
  });
  it("allows known preview variants and localhost only",()=>{for(const url of ["http://localhost:8080","https://id-preview--d26d2101-edd2-4ec5-890a-d755d981059c.lovable.app/welcome?step=2","https://id-preview-6--d26d2101-edd2-4ec5-890a-d755d981059c.lovable.app","https://id-preview-abcd1234--d26d2101-edd2-4ec5-890a-d755d981059c.lovable.app","https://id-preview--project.lovable.app","https://preview--mekong.lovable.app","https://preview-2--mekong.lovable.app","https://live--d26d2101-edd2-4ec5-890a-d755d981059c.workspace.lovable.app","https://test.lovableproject.com","https://app.lovableproject-dev.com"])expect(developerHostAllowed(url)).toBe(true);expect(developerHostAllowed("https://id-preview--app.lovable.app.evil.example")).toBe(false);expect(developerHostAllowed("https://random.lovable.app")).toBe(false);expect(developerHostAllowed("https://mekong-mosaic-guide.lovable.app")).toBe(false);});
  it("compares passcodes without accepting different input",async()=>{expect(await constantTimeCodeMatches("test-only-code","test-only-code")).toBe(true);expect(await constantTimeCodeMatches("wrong","test-only-code")).toBe(false);});
  it("trims both code inputs before comparison",async()=>{expect(await constantTimeCodeMatches("  test-only-code\n","\ttest-only-code ")).toBe(true);expect(await constantTimeCodeMatches(" wrong ","test-only-code")).toBe(false);});
  it("issues only the database owner session and never creates an account",async()=>{const f=fixture();const result=await issueDeveloperOwnerSession(f.admin as unknown as SupabaseClient<Database>,f.isolated as unknown as SupabaseClient<Database>);expect(result.user_id).toBe("verified-owner");expect(f.admin.auth.admin.createUser).not.toHaveBeenCalled();expect(f.admin.auth.admin.getUserById).toHaveBeenCalledWith("verified-owner");});
  it("signs into the same unlinked legacy owner without creating an account or requiring a Pi link",async()=>{const f=fixture({linked:false});const result=await issueDeveloperOwnerSession(f.admin as unknown as SupabaseClient<Database>,f.isolated as unknown as SupabaseClient<Database>);expect(result.user_id).toBe("verified-owner");expect(f.admin.from).not.toHaveBeenCalledWith("pi_identity_links");expect(f.admin.auth.admin.createUser).not.toHaveBeenCalled();});
  it.each([{multiple:true},{suspended:true},{otherSession:true}])("refuses ambiguous, suspended or mismatched owner identities: %j",async options=>{const f=fixture(options);await expect(issueDeveloperOwnerSession(f.admin as unknown as SupabaseClient<Database>,f.isolated as unknown as SupabaseClient<Database>)).rejects.toThrow("Developer login unavailable");});
});