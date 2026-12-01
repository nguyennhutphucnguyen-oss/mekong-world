import { describe, expect, it } from "vitest";
import { searchCountries, countryFromProfile } from "@/lib/mekong/countries";
describe("Home country search", () => {
  it("maps Vietnam aliases to VN, never the first country", () => {for (const value of ["Việt Nam", "Vietnam", "Viet Nam", "VN", "VNM"]) expect(countryFromProfile(value)).toBe("VN");});
  it("leaves unknown and empty countries unset", () => {expect(countryFromProfile("Atlantis")).toBeNull(); expect(countryFromProfile(" ")).toBeNull();});
  it("keeps a deliberately chosen UAE code", () => expect(countryFromProfile("AE")).toBe("AE"));
  it("matches Vietnamese names without accents, English names and ISO codes", () => {
    expect(searchCountries("han quoc", "vi")).toContain("KR");
    expect(searchCountries("phap", "vi")[0]).toBe("FR");
    expect(searchCountries("duc", "vi")).toContain("DE");
    expect(searchCountries("france", "vi")).toContain("FR");
    expect(searchCountries("jp", "vi")).toContain("JP");
  });
});
