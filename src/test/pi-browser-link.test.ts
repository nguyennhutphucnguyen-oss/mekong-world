import { describe, expect, it } from "vitest";
import { piBrowserTarget, piDeepLink } from "@/lib/mekong/pi-browser-link";
describe("Pi Browser target", () => {
  it("prefers the PiNet link", () => expect(piBrowserTarget("https://mekong.pinet.com", "https://mekong.world", "/welcome?step=2")).toBe("https://mekong.pinet.com/welcome?step=2"));
  it("uses the public site when no PiNet link", () => expect(piBrowserTarget(undefined, "https://mekong.world/", "/welcome")).toBe("https://mekong.world/welcome"));
  it("never uses a preview host and reports unpublished", () => { expect(piBrowserTarget(undefined, "https://id-preview--abc.lovable.app", "/")).toBeNull(); expect(piBrowserTarget(undefined, undefined, "/")).toBeNull(); });
  it("builds the pi:// deep link", () => expect(piDeepLink("https://mekong.world/welcome?step=2")).toBe("pi://mekong.world/welcome?step=2"));
});
