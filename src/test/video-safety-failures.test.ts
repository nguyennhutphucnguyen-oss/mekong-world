import { describe,it,expect,vi } from "vitest";
const gateway=vi.hoisted(()=>({generateChatCompletion:vi.fn()}));
vi.mock("@lovable.dev/ai-gateway",async(original)=>({...await original<typeof import("@lovable.dev/ai-gateway")>(),generateChatCompletion:gateway.generateChatCompletion}));
import { assessVideo,inspectMp4 } from "@/lib/mekong/video-safety.server";
describe("bounded video failure handling",()=>{
 it("rejects forged video bytes before inference",()=>{expect(()=>inspectMp4(new Uint8Array([1,2,3]))).toThrow();});
 it("keeps unsupported formats private without AI spending",async()=>{const result=await assessVideo(new Blob(["not video"],{type:"video/mp4"}));expect(result.safety).toBe("review");expect(result.evidence).toBe(null);expect(result.attempted).toBe(false);expect(gateway.generateChatCompletion).not.toHaveBeenCalled();});
 it("rejects oversized input before parsing",()=>{expect(()=>inspectMp4(new Uint8Array(10*1024*1024+1))).toThrow();});
});
