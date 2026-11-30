import { describe,it,expect } from "vitest";
import { captureTimestampSignal,blueskyPost,publicShareEvidence,trustedMetrics,visitEvidenceSchema } from "@/lib/mekong/fraud";
import { INTERACTION_POINTS } from "@/lib/mekong/rewards";
describe("Task 11 integrity rules",()=>{
 it("preserves +1 like",()=>expect(INTERACTION_POINTS.like).toBe(1));
 it("preserves +2 comment",()=>expect(INTERACTION_POINTS.comment).toBe(2));
 it("preserves +3 verified share",()=>expect(INTERACTION_POINTS.share).toBe(3));
 it("copying a link alone is not verified",()=>expect(publicShareEvidence("link copied",["https://mekong.example/gallery?photo=a"],"nonce","https://mekong.example/gallery?photo=a")).toBe(false));
 it("requires both public ownership challenge and exact shared link",()=>{expect(publicShareEvidence("MW-nonce",["https://mekong.example/gallery?photo=a"],"nonce","https://mekong.example/gallery?photo=a")).toBe(true);expect(publicShareEvidence("MW-nonce",["https://other.example/gallery?photo=a"],"nonce","https://mekong.example/gallery?photo=a")).toBe(false);});
 it("never fetches arbitrary evidence hosts",()=>{expect(blueskyPost("https://bsky.app/profile/user.test/post/abc")).toEqual({actor:"user.test",key:"abc"});expect(blueskyPost("https://localhost/profile/user/post/abc")).toBe(null);expect(blueskyPost("https://bsky.app.evil.test/profile/user/post/abc")).toBe(null);});
 it("excludes confirmed fraudulent metrics, not legitimate frequent activity",()=>expect(trustedMetrics([{metric_eligible:true},{metric_eligible:false},{metric_eligible:true}])).toHaveLength(2));
 it("flags future capture timestamps without treating absent metadata as fraud",()=>{expect(captureTimestampSignal(undefined,0)).toBe("absent");expect(captureTimestampSignal(new Date(172800000),0)).toBe("future_metadata_review_only");expect(captureTimestampSignal(new Date(0),0)).toBe("unverified_metadata");});
 it("upload GPS is not independent visit evidence",()=>{expect(visitEvidenceSchema.safeParse("gps").success).toBe(false);expect(visitEvidenceSchema.safeParse("receipt").success).toBe(true);});
});