import { describe, expect, it } from "vitest";
import { INTERACTION_POINTS, INITIAL_POINTS_PER_PI, commentRewardKey, originalPostingRewardAllowed, referencePi, rewardConfigSchema, normalizeShareEvidence } from "@/lib/mekong/rewards";
import { pointBalances, rankProgress } from "@/lib/mekong/passport";
const post = {status:"published",reward_eligible:true,is_draft:false,media_review_state:"approved",media_path:"owner/photo.jpg",attachments:[],is_gallery:true,forum_country:null,firsthand_confirmed:true,photo_provenance:{source:"original"}};
describe("Task 10 reward rules",()=>{
  it("rewards valid likes +1",()=>expect(INTERACTION_POINTS.like).toBe(1));
  it("rewards approved comments +2",()=>expect(INTERACTION_POINTS.comment).toBe(2));
  it("rewards verified shares +3",()=>expect(INTERACTION_POINTS.share).toBe(3));
  it("starts with 5000 Points = 1 Pi reference",()=>expect(referencePi(5000,INITIAL_POINTS_PER_PI)).toBe(1));
  it("allows founder-configurable posting amounts including zero",()=>{
    expect(rewardConfigSchema.safeParse({posting_points:17,points_per_pi:5000,planned_budget_pi:0,reason:"Reviewed reference configuration"}).success).toBe(true);
    expect(rewardConfigSchema.safeParse({posting_points:-1,points_per_pi:5000,planned_budget_pi:0,reason:"Reviewed reference configuration"}).success).toBe(false);
  });
  it("never rewards sourced media posts",()=>expect(originalPostingRewardAllowed({...post,photo_provenance:{source:"external"}})).toBe(false));
  it("requires checked, separately eligible original media",()=>{
    expect(originalPostingRewardAllowed(post)).toBe(true);
    expect(originalPostingRewardAllowed({...post,media_review_state:"unchecked"})).toBe(false);
    expect(originalPostingRewardAllowed({...post,reward_eligible:false})).toBe(false);
    expect(originalPostingRewardAllowed({...post,media_path:null})).toBe(false);
  });
  it("treats repeated comment text as the same reward key",()=>{
    expect(commentRewardKey("a"," Thoughtful  comment ")).toBe(commentRewardKey("a","THOUGHTFUL comment"));
    expect(commentRewardKey("b","Thoughtful comment")).not.toBe(commentRewardKey("a","Thoughtful comment"));
  });
  it("does not lower lifetime rank on spending",()=>{
    const balance=pointBalances([{kind:"earn",amount:6000},{kind:"redeem",amount:5000}]);
    expect(balance).toEqual({lifetime:6000,redeemable:1000});
    expect(rankProgress(balance.lifetime,[{id:"a",min:0,en:"A",vi:"A",frame:"explorer"},{id:"b",min:5000,en:"B",vi:"B",frame:"legend"}]).rank?.id).toBe("b");
  });
  it("normalizes evidence links and rejects insecure or credential-bearing URLs",()=>{
    expect(normalizeShareEvidence("https://EXAMPLE.org/share/123#fragment")).toBe("https://example.org/share/123");
    expect(()=>normalizeShareEvidence("http://example.org/share/123")).toThrow();
    expect(()=>normalizeShareEvidence("https://u:p@example.org/share/123")).toThrow();
  });
});
