import {describe,it,expect} from "vitest";
import {testCustomerLoginSchema,testCustomerSlot,TEST_SESSION_MINUTES,testCustomerExcluded} from "@/lib/mekong/test-customer";
import {developerLoginAllowed} from "@/lib/mekong/developer-login";
describe("temporary customer testing",()=>{
 it("offers exactly two customer targets without arbitrary account ids",()=>{expect(testCustomerSlot("test1")).toBe(1);expect(testCustomerSlot("test2")).toBe(2);expect(testCustomerLoginSchema.safeParse({code:"test-only",target:"admin"}).success).toBe(false);expect(testCustomerLoginSchema.safeParse({code:"test-only",target:"test1",user_id:"arbitrary"}).success).toBe(false);});
 it("requires the owner code and expires after 30 minutes",()=>{expect(testCustomerLoginSchema.safeParse({code:"",target:"test1"}).success).toBe(false);expect(TEST_SESSION_MINUTES).toBe(30);});
 it("excludes test customers even when real Pi-linked eligibility is otherwise met",()=>expect(testCustomerExcluded({isTest:true,piLinked:true,owner:false})).toBe(true));
 it("refuses disabled and published-origin test login",()=>{const base={enabled:"true",configured:true,requestUrl:"http://localhost:8080",origin:"http://localhost:8080",piBrowser:false};expect(developerLoginAllowed({...base,enabled:"false"})).toBe(false);expect(developerLoginAllowed({...base,requestUrl:"https://mekong-mosaic-guide.lovable.app",origin:"https://mekong-mosaic-guide.lovable.app"})).toBe(false);});
});