import { describe, expect, it } from "vitest";
import { COUNTRY_CODES } from "@/lib/mekong/countries";
import { pickCountryCover } from "@/components/mekong/country-guide";
import { COUNTRY_GUIDE_TABS, COUNTRY_GUIDE_KINDS, compactGuide, countryGuideSchema, countrySummaryText } from "@/lib/mekong/knowledge";

const full = countryGuideSchema.parse({
  country: "CL", checked_at: "2026-12-01T04:50:00Z", version: "v7",
  facts: { capital: "Santiago", population: 18480432, area_km2: 756102, currencies: ["CLP"], languages: ["Spanish"], ethnic_groups: ["Mapuche"], calling_code: "+56", driving_side: "right", wikidata: "Q298" },
  sections: { overview: [{ heading: "Overview", text: "Original country text", source: { name: "Wikipedia", url: "https://en.wikipedia.org/wiki/Chile", license: "CC BY-SA 4.0" } }], care: [{ heading: "Visa", text: "Original care advice", source: { name: "Wikivoyage", url: "https://en.wikivoyage.org/wiki/Chile", license: "CC BY-SA 4.0" } }] },
  attractions: [{ id: "Q1", name: "Natural scenery", kind: "nature", latitude: -33, longitude: -70, distance_km: null, image: null, source_url: "https://www.wikidata.org/wiki/Q1" }],
  heritage: [{ id: "Q2", name: "Heritage site", url: "https://www.wikidata.org/wiki/Q2" }],
  festivals: [{ id: "Q3", name: "Festival", url: "https://www.wikidata.org/wiki/Q3" }], dishes: [{ id: "Q4", name: "Cuisine", url: "https://www.wikidata.org/wiki/Q4" }],
  photos: ["Q1", "Q2", "Q3"].map(entity_id => ({ entity_id, url: `https://upload.wikimedia.org/${entity_id}.jpg`, label: entity_id, author: "Photographer", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/", source: `https://commons.wikimedia.org/wiki/File:${entity_id}.jpg` })), unavailable: [],
});
describe("Shared compact Country Guide data policy", () => {
  it("prefers a scenery entity photo over the stored cover without changing source credits", () => {
    const stored = full.photos.find(p => p.entity_id === "Q2");
    if (!stored) throw new Error("Missing fixture cover");
    const photo = pickCountryCover({ ...full, cover: stored });
    expect(photo?.entity_id).toBe("Q1");
    expect(photo?.label).toBe("Natural scenery");
    expect(photo?.author).toBe("Photographer");
    expect(pickCountryCover({ ...full, attractions: [], cover: stored })).toEqual(stored);
  });
  it("keeps a nullable introduction compatible with existing stored guides", () => {
    expect(full.summary).toBeNull();
    expect(compactGuide({ ...full, summary: "Chile is in South America." }).summary).toBe("Chile is in South America.");
  });
  it("limits Wikipedia intros to two complete sentences and 240 characters", () => {
    expect(countrySummaryText("Vietnam is in Asia. Hanoi is its capital. A third sentence.")).toBe("Vietnam is in Asia. Hanoi is its capital.");
    expect(countrySummaryText(`Chile is in South America. ${"A".repeat(230)}.`)).toBe("Chile is in South America.");
    expect(countrySummaryText(`${"A".repeat(240)}.`)).toBeNull();
    expect(countrySummaryText("")).toBeNull();
    expect(countrySummaryText("Việt Nam ở châu Á. Thủ đô là Hà Nội. Câu thứ ba.", "vi")).toBe("Việt Nam ở châu Á. Thủ đô là Hà Nội.");
  });
  it("defaults to Community and exposes only the three requested destinations", () => {
    expect(COUNTRY_GUIDE_TABS).toEqual(["community", "scenery", "heritage"]);
  });
  it("collects only nature and heritage candidates for the guide-only pipeline", () => {
    expect(COUNTRY_GUIDE_KINDS).toEqual(["nature", "heritage"]);
  });
  it("withholds removed prose, events and cuisine from all 249 returned guides", () => {
    expect(COUNTRY_CODES).toHaveLength(249);
    for (const country of COUNTRY_CODES) {
      const guide = compactGuide({ ...full, country });
      expect(guide.country).toBe(country);
      expect(guide.sections).toEqual({}); expect(guide.festivals).toEqual([]); expect(guide.dishes).toEqual([]);
      expect(guide.photos.map(p => p.entity_id)).toEqual(["Q1", "Q2"]);
      expect(guide.attractions.map(p => p.id)).toEqual(["Q1"]); expect(guide.heritage.map(p => p.id)).toEqual(["Q2"]);
    }
  });
  it("preserves original travel advice and stored removed content without mutation", () => {
    const before = structuredClone(full);
    const compact = compactGuide(full);
    expect(full).toEqual(before); expect(full.sections["care"]?.[0]?.text).toBe("Original care advice");
    expect(full.festivals).toHaveLength(1); expect(full.photos).toHaveLength(3);
    expect(compact.facts.capital).toBe("Santiago"); expect(compact.facts.currencies).toEqual(["CLP"]);
  });
});
