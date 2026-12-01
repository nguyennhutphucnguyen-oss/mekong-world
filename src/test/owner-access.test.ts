import {describe, expect, it} from "vitest";
import {ownerAccessAllowed} from "@/lib/mekong/owner-access";
describe("owner console authorization", () => {
  it("authorizes only the server-confirmed owner", () => expect(ownerAccessAllowed({data: true, error: null})).toBe(true));
  it("denies a non-owner role response", () => expect(ownerAccessAllowed({data: false, error: null})).toBe(false));
  it("denies failed role verification", () => expect(ownerAccessAllowed({data: true, error: new Error("permission denied")})).toBe(false));
  it("denies absent or truthy but unverified role values", () => {expect(ownerAccessAllowed({data: null, error: null})).toBe(false); expect(ownerAccessAllowed({data: "owner", error: null})).toBe(false);});
});