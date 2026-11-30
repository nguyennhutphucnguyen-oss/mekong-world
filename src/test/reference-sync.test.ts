import { describe, expect, it } from "vitest";
import { dedupe, parseOverpass, parseWikidata } from "@/lib/mekong/reference-sync.server";
describe("reference sync", () => {
  it("drops items without real coordinates", () => {
    expect(parseOverpass([{ type: "node", id: 1, tags: { name: "X", tourism: "museum" } }])).toHaveLength(0);
    expect(parseWikidata([{ item: { value: "http://www.wikidata.org/entity/Q5" }, label: { value: "Y" } }])).toHaveLength(0);
  });
  it("links OSM duplicates of a Wikidata item or same-name place within 75 m", () => {
    const wd = parseWikidata([{ item: { value: "http://www.wikidata.org/entity/Q9" }, label: { value: "Bảo tàng Cần Thơ" }, loc: { value: "Point(105.78 10.03)" } }]);
    const osm = parseOverpass([{ type: "node", id: 2, lat: 10.0302, lon: 105.7801, tags: { name: "Bao tang Can Tho", tourism: "museum" } }, { type: "way", id: 3, center: { lat: 10.05, lon: 105.8 }, tags: { name: "Other", tourism: "attraction", wikidata: "Q9" } }]);
    const out = dedupe([...osm, ...wd], []);
    expect(out.find((r) => r.id === "wd:Q9")?.canonical_ref).toBeNull();
    expect(out.filter((r) => r.source === "openstreetmap").every((r) => r.canonical_ref === "wd:Q9")).toBe(true);
    expect(dedupe(wd, out)).toHaveLength(0);
  });
});
