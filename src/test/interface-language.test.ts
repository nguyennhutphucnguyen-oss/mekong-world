import {describe, expect, it} from "vitest";
import {INTERFACE_LANGUAGE_CODES, resolveInterfaceLanguage, interfaceLocale} from "@/lib/mekong/interface-language";
import {LANGUAGE_CODES} from "@/lib/mekong/languages";
describe("interface language boundaries", () => {
  it("offers only Vietnamese and English for the app", () => expect(INTERFACE_LANGUAGE_CODES).toEqual(["vi", "en"]));
  it("maps unsupported interface languages by country, never RTL", () => {expect(resolveInterfaceLanguage("ar", "VN")).toBe("vi"); expect(resolveInterfaceLanguage("ar", "BE")).toBe("en");});
  it("preserves explicit English and Vietnamese", () => {expect(resolveInterfaceLanguage("en", "VN")).toBe("en"); expect(resolveInterfaceLanguage("vi-VN", "BE")).toBe("vi");});
  it("retains all 30 AI translation languages", () => {expect(LANGUAGE_CODES).toHaveLength(30); expect(LANGUAGE_CODES).toContain("ar");});
  it("formats interface values in the selected locale", () => {expect(interfaceLocale("vi")).toBe("vi-VN"); expect(interfaceLocale("en")).toBe("en-US");});
});