import { describe, it, expect } from "vitest";
import { revalidateGuide, splitLanguageClaims, eventStatus, selectCover, KNOWLEDGE_REVISION } from "@/lib/mekong/knowledge-quality";
const base = { version: "v4", sections: { people: [{ heading: "Talk", text: "Hello phrases" }, { heading: "Society", text: "Family life" }] }, heritage: [{ id: "Q1" }], attractions: [{ id: "Q1", kind: "nature" }, { id: "Q2", kind: "heritage" }, { id: "Q3", kind: "nature" }], photos: [{ url: "https://x/Poland_locator_map.png" }, { url: "https://x/Old_town.jpg" }, { url: "https://x/Old_town.jpg" }], cities: [], festivals: [], dishes: [] };
describe("Global synchronization rules", () => {
  it("revalidates legacy guides with current rules and marks them for upgrade", () => {
    const g = revalidateGuide(base);
    expect(g.stale).toBe(true);
    expect(g.sections.people.map(b => b.heading)).toEqual(["Society"]);
    expect(g.attractions.map(a => a.id)).toEqual(["Q3"]);
    expect(g.photos.map(p => p.url)).toEqual(["https://x/Old_town.jpg"]);
    expect(revalidateGuide({ ...base, version: KNOWLEDGE_REVISION }).stale).toBe(false);
  });
  it("treats preferred-rank P37 claims as national languages and the rest as regional", () => {
    const r = splitLanguageClaims([{ rank: "preferred" }, { rank: "normal" }, { rank: "normal", qualifiers: { P518: [{}] } }]);
    expect(r.official).toHaveLength(1); expect(r.regional).toHaveLength(2);
    expect(splitLanguageClaims([{ rank: "normal" }, { rank: "normal", qualifiers: { P518: [{}] } }]).official).toHaveLength(1);
  });
  it("derives event status only from source-stated dates", () => {
    const now = new Date("2026-12-01T10:00:00Z");
    expect(eventStatus({ start: "2026-12-10", end: null, recurring: null, source_status: null }, now)).toEqual({ status: "upcoming", next: "2026-12-10" });
    expect(eventStatus({ start: "2026-11-28", end: "2026-12-03", recurring: null, source_status: null }, now).status).toBe("ongoing");
    expect(eventStatus({ start: null, end: null, recurring: "1 May", source_status: null }, now)).toEqual({ status: "upcoming", next: "2027-05-01" });
    expect(eventStatus({ start: null, end: null, recurring: null, source_status: "cancelled" }, now).status).toBe("cancelled");
    expect(eventStatus({ start: null, end: null, recurring: null, source_status: null }, now).status).toBe("undated");
  });
  it("chooses the most documented landmark with a landscape hero photo as cover", () => {
    const photos = [{ url: "a", entity_id: "Q1", width: 1600, height: 900 }, { url: "b", entity_id: "Q2", width: 800, height: 1200 }, { url: "c", entity_id: "QC", width: 1600, height: 1000 }];
    expect(selectCover(photos, [{ id: "Q1", weight: 5 }, { id: "Q2", weight: 90 }], "QC")?.url).toBe("a");
    expect(selectCover(photos.slice(1), [{ id: "Q2", weight: 90 }], "QC")?.url).toBe("c");
  });
});
