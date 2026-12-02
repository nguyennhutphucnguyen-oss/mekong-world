import {describe,it,expect} from "vitest";
import {sessionFailure} from "@/lib/mekong/session-recovery";
describe("account session recovery",()=>{
  it.each(["TEST_SESSION_EXPIRED","Test access expired or unavailable outside preview","Unauthorized"])("returns %s to sign-in",message=>expect(sessionFailure(new Error(message))).toBe("expired"));
  it("does not sign out for a temporary network failure",()=>expect(sessionFailure(new Error("Failed to fetch"))).toBe("network"));
  it("identifies a refused preview host separately",()=>expect(sessionFailure(new Error("TEST_HOST_REFUSED"))).toBe("host"));
  it("identifies disabled test login separately",()=>expect(sessionFailure(new Error("TEST_LOGIN_DISABLED"))).toBe("disabled"));
  it("returns an authentication 401 response to sign-in",()=>expect(sessionFailure({status:401})).toBe("expired"));
});