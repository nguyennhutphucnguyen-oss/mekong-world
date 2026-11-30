import { describe,it,expect,vi,beforeEach } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
const mocks=vi.hoisted(()=>({check:vi.fn(),final:vi.fn(),media:vi.fn()}));
vi.mock("@/lib/mekong/moderation.server",()=>({checkCommunityContent:mocks.check}));
vi.mock("@/lib/mekong/media-check.server",()=>({checkSharedMedia:mocks.media}));
vi.mock("@/integrations/supabase/client.server",()=>({supabaseAdmin:{rpc:mocks.final}}));
import { moderateSubmission } from "@/lib/mekong/submission-moderation.server";
function client(video=false,draft=false,withoutMedia=false,contradiction=false){
 const row={is_feedback:true,firsthand_confirmed:false,body:contradiction?"I have not visited this place. This is not a genuine review.":withoutMedia?"":"An honest firsthand review.",revision:7,is_draft:draft,media_type:withoutMedia?null:"image",media_path:withoutMedia?null:"u/one.jpg",business_name:"Cafe",food_name:"Soup",address:"Sa Dec",rating:1,suggested_place:"",review_items:[{kind:"food",name:"Soup",amount:25000,currency:"VND"}],attachments:withoutMedia?[]:[{path:"u/one.jpg",type:"image",caption:"First capture"},{path:"u/two.jpg",type:video?"video":"image",caption:"Second capture"}]};
 const signed=vi.fn(async(path:string)=>({data:{signedUrl:`https://media.test/${path}`},error:null}));
 const chain={select:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),neq:vi.fn().mockReturnThis(),order:vi.fn().mockReturnThis(),single:vi.fn(async()=>({data:row,error:null})),limit:vi.fn(async()=>({data:[],error:null}))};
 const db={from:()=>chain,storage:{from:()=>({createSignedUrl:signed})}} as unknown as SupabaseClient<Database>;
 return {db,signed};
}
beforeEach(()=>{vi.clearAllMocks();mocks.check.mockResolvedValue({decision:"approve",reason:"Safe firsthand review"});mocks.final.mockResolvedValue({data:true,error:null});mocks.media.mockImplementation(async (_db,input)=>input.type==="video"?{decision:"review",reason:"Video checks unavailable"}:{decision:"approve",reason:"Media safe",sha256:"hash"});});
describe("Persisted feedback safety",()=>{
 it("rejects explicitly non-genuine experience even if AI would approve harmless text",async()=>{
  expect((await moderateSubmission(client(false,false,true,true).db,"u","post","p")).status).toBe("hidden");
  expect(mocks.check).not.toHaveBeenCalled();
  expect(mocks.final).toHaveBeenCalledWith("finalize_feedback_revision",expect.objectContaining({_decision:"reject"}));
 });
 it("checks every photo and caption, and finalizes only the checked revision",async()=>{
  const {db,signed}=client();expect((await moderateSubmission(db,"u","post","p")).status).toBe("published");
  expect(mocks.media).toHaveBeenCalledTimes(2);
  expect(mocks.media.mock.calls.map(c=>c[1].path)).toEqual(["u/one.jpg","u/two.jpg"]);
  expect(mocks.final).toHaveBeenCalledWith("record_post_media_review",{_id:"p",_user:"u",_revision:7,_state:"approved"});
  expect(mocks.check.mock.calls[0]?.[0].text).toContain("Second capture");
  expect(mocks.final).toHaveBeenCalledWith("finalize_feedback_revision",{_id:"p",_user_id:"u",_revision:7,_decision:"approve",_reason:"Safe firsthand review"});
 });
 it("keeps a mixed photo/video review unpublished without pretending to inspect video",async()=>{
  expect((await moderateSubmission(client(true).db,"u","post","p")).status).toBe("pending");expect(mocks.check).not.toHaveBeenCalled();
 });
 it("never sends private drafts for AI publication",async()=>{
  expect((await moderateSubmission(client(false,true).db,"u","post","p")).status).toBe("pending");expect(mocks.check).not.toHaveBeenCalled();expect(mocks.final).not.toHaveBeenCalled();
 });
 it("does not claim publication when the checked revision was replaced",async()=>{
  mocks.final.mockResolvedValue({data:false,error:null});expect((await moderateSubmission(client().db,"u","post","p")).status).toBe("pending");
 });
 it("moderates rating-only feedback without inventing original media or visits",async()=>{
  expect((await moderateSubmission(client(false,false,true).db,"u","post","p")).status).toBe("published");
  expect(mocks.media).not.toHaveBeenCalled();
  const request=mocks.check.mock.calls[0]?.[0];
  expect(JSON.parse(request.text).body).toBe("");
  expect(JSON.parse(request.text).rating).toBe(1);
  expect(request.context).toContain("Do not invent experience evidence");
 });
 it("does not mark customer review attachments as personally captured without evidence",async()=>{
  await moderateSubmission(client().db,"u","post","p");
  expect(mocks.media.mock.calls[0]?.[1].source).toBe("external");
 });
});
