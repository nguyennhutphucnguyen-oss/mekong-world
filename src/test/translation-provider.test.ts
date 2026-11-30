import { describe,it,expect,vi,beforeEach } from "vitest";
const gateway=vi.hoisted(()=>({generateResponse:vi.fn()}));
vi.mock("@lovable.dev/ai-gateway",async(original)=>({...await original<typeof import("@lovable.dev/ai-gateway")>(),generateResponse:gateway.generateResponse}));
import { translateText } from "@/lib/mekong/translation.server";
const response=(ok:boolean,text:string)=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify({ok,text})}]}]});
describe("translation provider failures",()=>{
 beforeEach(()=>gateway.generateResponse.mockReset());
 it("restores original price after real-response contract validation",async()=>{gateway.generateResponse.mockResolvedValue(response(true,"Giá ⟦MW0⟧ VND"));expect(await translateText("Price 125000 VND","vi")).toBe("Giá 125000 VND");});
 it("never substitutes fake translations when the provider returns a failed response",async()=>{gateway.generateResponse.mockResolvedValue({status:"failed",output:[]});await expect(translateText("Hello","vi")).rejects.toThrow("Original text is unchanged");expect(gateway.generateResponse).toHaveBeenCalledTimes(1);});
 it("fails safely when a provider changes important numeric details",async()=>{gateway.generateResponse.mockResolvedValue(response(true,"Giá 100 VND"));await expect(translateText("Price 125000 VND","vi")).rejects.toThrow();});
 it("honors uncertain translation refusals",async()=>{gateway.generateResponse.mockResolvedValue(response(false,""));await expect(translateText("ambiguous text","ar")).rejects.toThrow();});
});
