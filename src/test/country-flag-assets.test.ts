import { describe, expect, it } from "vitest";
import { COUNTRY_CODES } from "@/lib/mekong/countries";
import { countryFlagSource } from "@/lib/mekong/country-flag-assets";
describe("bundled country flags", () => {
  it("resolves every one of the 249 maintained ISO countries", () => {
    expect(COUNTRY_CODES).toHaveLength(249);
    expect(COUNTRY_CODES.filter(c => !countryFlagSource(c))).toEqual([]);
  });
  it("resolves lowercase country codes", () => expect(countryFlagSource("vn")).toBe(countryFlagSource("VN")));
  it("uses the globe fallback for an unavailable flag rather than letters", () => expect(countryFlagSource("INVALID")).toBeNull());
});