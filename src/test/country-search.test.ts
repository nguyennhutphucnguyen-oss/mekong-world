import { describe, expect, it } from "vitest";
import { searchCountries } from "@/lib/mekong/countries";
describe("Home country search", () => {
  it("matches Vietnamese names without accents, English names and ISO codes", () => {
    expect(searchCountries("han quoc", "vi")).toContain("KR");
    expect(searchCountries("phap", "vi")[0]).toBe("FR");
    expect(searchCountries("duc", "vi")).toContain("DE");
    expect(searchCountries("france", "vi")).toContain("FR");
    expect(searchCountries("jp", "vi")).toContain("JP");
  });
});
