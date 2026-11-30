import { describe, expect, it } from "vitest";
import { HOME_TABS, homeExploreFilters, genuineRecommendations, homeSafetyAlerts, forecastPointMatches } from "@/lib/mekong/home-discovery";
import { landmarkForCountry } from "@/lib/mekong/home-landmarks";
import type { SafetyAlert } from "@/lib/mekong/safety";

const gps = { latitude: 10, longitude: 106 };
const place = { is_demo: false, latitude: 10, longitude: 106, reliable_rating: 4.8, reliable_rating_count: 3, business_status: "operating", country_code: "VN", city: "Sa Dec", locality: "", province: "Dong Thap", season_months: [] };
const now = Date.parse("2026-11-30T12:00:00Z");
const alert: SafetyAlert = { id: "12000000-0000-4000-8000-000000000001", source_id: "12000000-0000-4000-8000-000000000002", external_key: "genuine-source", title: "Source title", summary: "Official source summary", translations: {}, kind: "flood", severity: "warning", source_url: "https://www.gdacs.org/report.aspx?eventid=1", source_name: "GDACS", source_time: "2026-11-30T10:00:00Z", verified_at: "2026-11-30T11:00:00Z", expires_at: "2026-12-01T12:00:00Z", starts_at: "2026-11-30T10:00:00Z", area: { type: "point", ...gps, radius_km: 50 }, area_label: "Source affected area", active: true, verification: "official_feed", revision: 1 };

describe("Adaptive Home geographic and evidence boundaries", () => {
  it("keeps exactly Home, Flow, Create, Translate and Profile destinations", () => expect(HOME_TABS).toEqual(["/", "/flow", "/create", "/translate", "/profile"]));
  it("does not substitute a destination for missing actual GPS", () => expect(homeExploreFilters({ country: "FR" }, null)).toBeNull());
  it("defaults nearby categories to actual GPS within 10 km", () => expect(homeExploreFilters({ country: "FR" }, gps)).toEqual({ ...gps, radius: 10, sort: "reliable" }));
  it("keeps browsing country/city/locality distinct from actual GPS", () => expect(homeExploreFilters({ mode: "destination", country: "FR", city: "Paris", locality: "Montmartre" }, gps)).toEqual({ country: "FR", city: "Paris", locality: "Montmartre", sort: "reliable" }));
  it("excludes demo listings from genuine recommendations", () => expect(genuineRecommendations([{ ...place, is_demo: true }, place], {}, gps, 11)).toEqual([place]));
  it("excludes locations outside the actual nearby radius", () => expect(genuineRecommendations([place, { ...place, latitude: 10.11 }], {}, gps, 11)).toEqual([place]));
  it("only returns places in the selected country city and locality", () => expect(genuineRecommendations([place, { ...place, country_code: "FR" }], { mode: "destination", country: "FR", city: "Paris" }, gps, 11)).toEqual([]));
  it("preserves null ratings rather than fabricating a score", () => expect(genuineRecommendations([{ ...place, reliable_rating: null, reliable_rating_count: 0 }], {}, gps, 11)[0]?.reliable_rating).toBeNull());
  it("prioritizes actual reliable ratings", () => expect(genuineRecommendations([{ ...place, reliable_rating: 3 }, place], {}, gps, 11)[0]?.reliable_rating).toBe(4.8));
  it("does not promote closed or out-of-season businesses", () => expect(genuineRecommendations([{ ...place, business_status: "temporarily_closed" }, { ...place, season_months: [5] }], {}, gps, 11)).toEqual([]));
  it("targets current warnings within 50 km, not distant customers", () => { expect(homeSafetyAlerts([alert], gps, [], now)).toEqual([alert]); expect(homeSafetyAlerts([alert], { latitude: 11, longitude: 106 }, [], now)).toEqual([]); });
  it("keeps Home clean without actual or planned relevance", () => expect(homeSafetyAlerts([alert], null, [], now)).toEqual([]));
  it("deduplicates actual and server-authorized trip warnings and expires old notices", () => { expect(homeSafetyAlerts([alert], gps, [alert], now)).toHaveLength(1); expect(homeSafetyAlerts([], null, [{ ...alert, expires_at: "2026-11-29T12:00:00Z" }], now)).toEqual([]); });
  it("does not use geocoded weather from another country", () => expect(forecastPointMatches({ latitude: 48.8, longitude: 2.3, country_code: "FR" }, { mode: "destination", country: "VN" })).toBe(false));
  it("never substitutes another country's image for an unsupported destination", () => { expect(landmarkForCountry("FR")?.label).toBe("Eiffel Tower, Paris"); expect(landmarkForCountry("AQ")).toBeNull(); });
});