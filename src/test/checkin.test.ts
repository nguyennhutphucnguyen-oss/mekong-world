import { describe, expect, it } from "vitest";
import { checkinFields, COMPOSER_DEFAULTS, NO_CHECKIN } from "@/lib/mekong/checkin";
const base = { name: "Chợ nổi Cái Răng", city: "Cần Thơ", country: "VN", placeId: "p1" };
describe("composer check-in", () => {
  it("local shows place, city and country with the app place", () => {
    expect(checkinFields({ ...base, level: "local" })).toEqual({ visibility: "public", country: "VN", locality: "Chợ nổi Cái Răng, Cần Thơ", place_id: "p1" });
  });
  it("country-only hides place and city", () => {
    expect(checkinFields({ ...base, level: "country" })).toEqual({ visibility: "public", country: "VN", locality: "", place_id: null });
  });
  it("no check-in hides location", () => {
    expect(checkinFields(NO_CHECKIN).visibility).toBe("hidden");
    expect(checkinFields({ ...base, level: "none" }).country).toBeNull();
  });
  it("removed fields keep defaults", () => {
    expect(COMPOSER_DEFAULTS).toEqual({ source: "original", rights_confirmed: true, sensitive: false });
  });
});
