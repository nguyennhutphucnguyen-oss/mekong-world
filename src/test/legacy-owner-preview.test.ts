import { describe, expect, it } from "vitest";
import { legacyPiLinkRequired } from "@/lib/mekong/pi-auth-policy";
describe("unlinked owner preview access", () => {
  it("lets the authenticated owner defer linking on enabled preview", () => expect(legacyPiLinkRequired(true, false, true, true)).toBe(false));
  it("requires owner Pi linking on public and Pi Browser requests", () => expect(legacyPiLinkRequired(true, false, true, false)).toBe(true));
  it("never lets customers or businesses bypass linking in preview", () => expect(legacyPiLinkRequired(true, false, false, true)).toBe(true));
  it("keeps a linked owner accessible after future linking", () => expect(legacyPiLinkRequired(true, true, true, false)).toBe(false));
});