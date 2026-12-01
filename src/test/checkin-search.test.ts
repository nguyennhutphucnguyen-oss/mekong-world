import { describe, expect, it } from "vitest";
import { crossCountryHint, normalizeQuery, osmKind, popularMatches, rankCheckinRows, shortCheckinLabel, type CheckinRow } from "@/lib/mekong/checkin-search";
const row = (name: string, kind: CheckinRow["kind"], country = "JP", region = ""): CheckinRow => ({ name, kind, country, region, latitude: 0, longitude: 0 });
describe("check-in location picker search", () => {
  it("normalises spacing and diacritics", () => { expect(normalizeQuery("New York")).toBe(normalizeQuery("newyork")); expect(normalizeQuery("Hồ Chí Minh")).toBe("hochiminh"); });
  it("filters to the chosen country", () => { expect(rankCheckinRows([row("Kyoto", "city"), row("Kyoto", "city", "US")], "kyoto", "JP")).toHaveLength(1); });
  it("ranks cities before landmarks and hides shops/streets unless an address is typed", () => {
    const r = rankCheckinRows([row("NEWYORK 千駄木", "food"), row("Newyork Street", "address"), row("Tokyo Tower", "landmark"), row("Tokyo", "city")], "tokyo", "JP");
    expect(r.map(x => x.name)).toEqual(["Tokyo", "Tokyo Tower"]);
    expect(rankCheckinRows([row("12 Chome Shibuya", "address")], "12 chome shibuya", "JP")).toHaveLength(1);
  });
  it("'newyork' with country US puts New York City first", () => {
    const r = rankCheckinRows([row("Newyork Deli", "food", "US"), ...popularMatches("newyork", "US")], "newyork", "US");
    expect(r[0]).toMatchObject({ name: "New York", kind: "city" });
  });
  it("offers a cross-country hint when the chosen country has no match", () => { expect(crossCountryHint("newyork", "JP")).toMatchObject({ name: "New York", country: "US" }); expect(crossCountryHint("newyork", "US")).toBeNull(); });
  it("shortens labels", () => {
    expect(shortCheckinLabel("Phường Ninh Kiều", "Thành phố Cần Thơ", "Việt Nam")).toBe("Ninh Kiều, Cần Thơ");
    expect(shortCheckinLabel("New York", "New York", "Hoa Kỳ")).toBe("New York, Hoa Kỳ");
  });
  it("classifies OSM types", () => { expect(osmKind("place", "city", "city")).toBe("city"); expect(osmKind("amenity", "cafe")).toBe("food"); expect(osmKind("tourism", "attraction")).toBe("landmark"); });
});
