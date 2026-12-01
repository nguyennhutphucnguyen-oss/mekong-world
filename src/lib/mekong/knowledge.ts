import { z } from "zod";
/** Shared, client-safe shapes for sourced travel knowledge. Every block carries its source and licence. */
export const GUIDE_SECTIONS = ["overview", "scenery", "heritage", "people", "culture", "cuisine", "festivals", "travel", "community"] as const;
export type GuideSection = typeof GUIDE_SECTIONS[number];
/** Visible Country Guide tabs; the legacy section catalog remains available to other travel tools. */
export const COUNTRY_GUIDE_TABS = ["community", "scenery", "heritage"] as const;
export type CountryGuideTab = typeof COUNTRY_GUIDE_TABS[number];
export const COUNTRY_GUIDE_KINDS = ["nature", "heritage"] as const;
export const CARE_TOPICS = ["visa", "transport", "weather", "accommodation", "currency", "language", "customs", "internet", "safety", "luggage"] as const;
export type CareTopic = typeof CARE_TOPICS[number];
export const sourceSchema = z.object({ name: z.string(), url: z.string(), license: z.string() });
export const textBlockSchema = z.object({ heading: z.string(), text: z.string(), source: sourceSchema, original_heading: z.string().optional() });
export const photoSchema = z.object({ url: z.string(), label: z.string(), author: z.string(), license: z.string(), licenseUrl: z.string(), source: z.string(), entity_id: z.string().optional(), role: z.enum(["hero", "documentary", "cover"]).optional(), width: z.number().optional(), height: z.number().optional() });
export const referencePlaceSchema = z.object({
  id: z.string().regex(/^(Q\d+|osm:[nwr]\d+)$/), name: z.string(), kind: z.enum(["restaurant", "cafe", "hotel", "attraction", "heritage", "nature", "museum"]),
  latitude: z.number(), longitude: z.number(), distance_km: z.number().nullable(), image: z.string().nullable(), source_url: z.string(),
});
export type ReferencePlace = z.infer<typeof referencePlaceSchema>;
export const countryGuideSchema = z.object({
  summary: z.string().nullable().default(null),
  country: z.string(), checked_at: z.string(), version: z.string().default("legacy"), language: z.string().default("en"), translation_status: z.enum(["original", "localized", "ai", "unavailable"]).default("original"),
  facts: z.object({ capital: z.string().nullable(), population: z.number().nullable(), area_km2: z.number().nullable(), currencies: z.array(z.string()), languages: z.array(z.string()), regional_languages: z.array(z.string()).default([]), language_scope_verified: z.boolean().default(false), ethnic_groups: z.array(z.string()).default([]), calling_code: z.string().nullable(), driving_side: z.string().nullable(), wikidata: z.string().nullable() }),
  sections: z.record(z.string(), z.array(textBlockSchema)),
  heritage: z.array(z.object({ id: z.string(), name: z.string(), url: z.string(), unesco_url: z.string().optional() })),
  attractions: z.array(referencePlaceSchema), photos: z.array(photoSchema), unavailable: z.array(z.string()),
  // Wikidata (CC0) entities; each links to its source item. Defaults keep older cached guides valid.
  cities: z.array(z.object({ id: z.string(), name: z.string(), url: z.string(), latitude: z.number(), longitude: z.number(), population: z.number().nullable() })).default([]),
  // Events keep only source-stated dates/locations; status is derived at read time, never guessed.
  festivals: z.array(z.object({ id: z.string(), name: z.string(), url: z.string(), description: z.string().nullable().default(null), start: z.string().nullable().default(null), end: z.string().nullable().default(null), recurring: z.string().nullable().default(null), location: z.string().nullable().default(null), source_status: z.enum(["cancelled", "postponed"]).nullable().default(null) })).default([]),
  cover: photoSchema.nullable().default(null),
  dishes: z.array(z.object({ id: z.string(), name: z.string(), url: z.string() })).default([]),
});
export type CountryGuide = z.infer<typeof countryGuideSchema>;
export type TextBlock = z.infer<typeof textBlockSchema>;

/** At most two complete introductory sentences, never a cut-off paragraph. */
export function countrySummaryText(text: string, language = "en"): string | null {
  // Pronunciation/official-name parentheticals make native intros (e.g. vi.wikipedia) exceed the limit.
  let clean = text.replace(/\s+/g, " ");
  for (let prev = ""; prev !== clean;) { prev = clean; clean = clean.replace(/\s*[(（][^()（）]*[)）]/g, ""); }
  clean = clean.replace(/\s+([,.;:])/g, "$1").trim();
  const sentences = [...new Intl.Segmenter(language, { granularity: "sentence" }).segment(clean)].slice(0, 2);
  let summary = "";
  for (const sentence of sentences) {
    const next = [summary, sentence.segment.trim()].filter(Boolean).join(" ");
    if (next.length > 240 || !/[.!?。！？]["'”’)]?$/.test(next)) break;
    summary = next;
  }
  return summary || null;
}

/** A read-only projection: never overwrite or delete the original full travel cache. */
export function compactGuide(guide: CountryGuide): CountryGuide {
  const attractions = guide.attractions.filter(r => r.kind === "nature" && !guide.heritage.some(h => h.id === r.id));
  const imageIds = new Set([...attractions, ...guide.heritage].map(r => r.id));
  if (guide.facts.wikidata) imageIds.add(guide.facts.wikidata);
  return { ...guide, sections: {}, attractions, cities: [], festivals: [], dishes: [],
    photos: guide.photos.filter(p => (p.entity_id && imageIds.has(p.entity_id)) || p.url === guide.cover?.url),
    facts: { ...guide.facts, ethnic_groups: [] } };
}

/** Split a MediaWiki plain-text extract into a lead and `== Heading ==` sections (any depth). */
export function splitExtract(text: string) {
  const parts = text.split(/\n(={2,4}) ?([^=\n]+?) ?\1\n/);
  const sections = new Map<string, string>(); sections.set("__lead", (parts[0] ?? "").trim());
  for (let i = 1; i + 2 < parts.length + 1; i += 3) { const h = (parts[i + 1] ?? "").trim(), body = (parts[i + 2] ?? "").trim(); if (h && body && !sections.has(h)) sections.set(h, body); }
  return sections;
}
/** Paragraph-safe trimming; never cuts mid-sentence when a sentence end is available. */
export function excerpt(text: string, max = 1400) {
  const clean = text.replace(/\n{3,}/g, "\n\n").trim(); if (clean.length <= max) return clean;
  const cut = clean.slice(0, max), end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(".\n"));
  return (end > max * 0.5 ? cut.slice(0, end + 1) : cut.trimEnd() + "…");
}
/** Which source headings feed each guide section, in priority order. */
export const SECTION_SOURCES: Record<Exclude<GuideSection, "community">, { voyage: string[]; wiki: string[] }> = {
  overview: { voyage: ["__lead", "Understand"], wiki: [] },
  scenery: { voyage: ["Regions", "Other destinations", "Terrain"], wiki: ["Geography"] },
  heritage: { voyage: ["History"], wiki: ["History"] },
  people: { voyage: ["People", "Society", "Way of life"], wiki: ["Society", "Way of life", "Ethnic groups", "People", "Family", "Religion", "Demographics"] },
  culture: { voyage: ["Respect"], wiki: ["Culture", "Art and architecture", "Arts"] },
  cuisine: { voyage: ["Eat", "Drink"], wiki: ["Cuisine"] },
  festivals: { voyage: ["Holidays", "Events", "Festivals"], wiki: ["Holidays", "Festivals", "Public holidays"] },
  travel: { voyage: ["Get in", "Get around", "Sleep", "Stay safe", "Stay healthy", "Talk"], wiki: ["Languages"] },
};
export const CARE_SOURCES: Record<Exclude<CareTopic, "weather" | "luggage">, string[]> = {
  visa: ["Entry requirements", "Visas", "Visa", "Get in"], transport: ["Get around", "By plane"], accommodation: ["Sleep"],
  currency: ["Money", "Buy"], language: ["Talk"], customs: ["Respect", "Customs"], internet: ["Connect", "Mobile", "Internet"], safety: ["Stay safe", "Stay healthy"],
};
/** Official government travel advice home pages for a traveller's nationality (only maintained national portals). */
export const NATIONAL_ADVICE: Record<string, { name: string; url: string }> = {
  GB: { name: "UK FCDO foreign travel advice", url: "https://www.gov.uk/foreign-travel-advice" },
  US: { name: "U.S. Department of State travel advisories", url: "https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories.html" },
  AU: { name: "Smartraveller (Australian Government)", url: "https://www.smartraveller.gov.au/destinations" },
  CA: { name: "Government of Canada travel advice", url: "https://travel.gc.ca/travelling/advisories" },
  NZ: { name: "SafeTravel (New Zealand Government)", url: "https://www.safetravel.govt.nz/destinations" },
  IE: { name: "Ireland Department of Foreign Affairs travel advice", url: "https://www.ireland.ie/en/dfa/overseas-travel/advice/" },
  DE: { name: "Auswärtiges Amt Reise- und Sicherheitshinweise", url: "https://www.auswaertiges-amt.de/de/ReiseUndSicherheit/reise-und-sicherheitshinweise" },
  FR: { name: "France Diplomatie — Conseils aux voyageurs", url: "https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/" },
  VN: { name: "Cục Lãnh sự — Bộ Ngoại giao Việt Nam", url: "https://lanhsuvietnam.gov.vn/" },
  JP: { name: "外務省 海外安全ホームページ", url: "https://www.anzen.mofa.go.jp/" },
  BE: { name: "SPF Affaires étrangères — Conseils aux voyageurs", url: "https://diplomatie.belgium.be/fr/pays" },
};
/** Official destination e-visa / immigration portals that are verified government domains. */
export const DESTINATION_ENTRY: Record<string, { name: string; url: string }> = {
  VN: { name: "Vietnam National Electronic Visa portal (Immigration Department)", url: "https://evisa.xuatnhapcanh.gov.vn/" },
  JP: { name: "Ministry of Foreign Affairs of Japan — Visa", url: "https://www.mofa.go.jp/j_info/visit/visa/index.html" },
  BE: { name: "Belgian Immigration Office", url: "https://dofi.ibz.be/en" },
  KH: { name: "Kingdom of Cambodia e-Visa (Ministry of Foreign Affairs)", url: "https://www.evisa.gov.kh/" },
  LA: { name: "Lao e-Visa (Ministry of Foreign Affairs)", url: "https://laoevisa.gov.la/" },
  TH: { name: "Thai e-Visa (Ministry of Foreign Affairs)", url: "https://www.thaievisa.go.th/" },
};
/** FCDO country slugs follow the GOV.UK naming; only used when the traveller is British. */
export function fcdoEntryUrl(countryNameEn: string) {
  const slug = countryNameEn.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return `https://www.gov.uk/foreign-travel-advice/${slug}/entry-requirements`;
}

/** Interest → reference place kinds used to draft an itinerary. */
export const INTERESTS = ["heritage", "nature", "culture", "food", "relax"] as const;
export type Interest = typeof INTERESTS[number];
const INTEREST_KINDS: Record<Interest, ReferencePlace["kind"][]> = { heritage: ["heritage"], nature: ["nature"], culture: ["museum", "attraction"], food: ["restaurant", "cafe"], relax: ["nature", "cafe"] };
/** Deterministic draft: spreads distinct matching references across days without inventing costs or times. */
export function draftItinerary(refs: ReferencePlace[], interests: Interest[], days: string[], perDay = 3) {
  const wanted = new Set((interests.length ? interests : INTERESTS).flatMap(i => INTEREST_KINDS[i]));
  const pool = refs.filter((r, i, all) => wanted.has(r.kind) && all.findIndex(x => x.id === r.id) === i);
  const out: { ref: ReferencePlace; date: string }[] = [];
  days.forEach((date, d) => { for (let k = 0; k < perDay; k++) { const ref = pool[d * perDay + k]; if (ref) out.push({ ref, date }); } });
  return out;
}

/** Fair rotation: every candidate is shown once per cycle; a new cycle never starts with the item just shown. */
export function nextRotation(queue: number[], size: number, last: number, random: () => number) {
  if (size <= 1) return { index: 0, queue: [] as number[] };
  let q = queue.filter(i => i < size && i !== last);
  if (!q.length) {
    q = Array.from({ length: size }, (_, i) => i).filter(i => i !== last);
    for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [q[i], q[j]] = [q[j]!, q[i]!]; }
  }
  return { index: q[0]!, queue: q.slice(1) };
}
export const SHOWCASE_SLOTS = ["restaurants", "cafes", "hotels", "attractions"] as const;
export type ShowcaseSlot = typeof SHOWCASE_SLOTS[number];
export const SLOT_CATEGORIES: Record<ShowcaseSlot, string[]> = { restaurants: ["food", "specialties"], cafes: ["coffee"], hotels: ["hotels", "homestays"], attractions: ["culture", "flowers", "crafts", "experiences", "festivals"] };
export const SLOT_REFERENCE_KINDS: Record<ShowcaseSlot, ReferencePlace["kind"][]> = { restaurants: ["restaurant"], cafes: ["cafe"], hotels: ["hotel"], attractions: ["attraction", "museum", "heritage", "nature"] };

/** On-device arrival memory: only a hashed locality key and ~11 km rounded point are kept. */
export type ArrivalMemory = { key: string; lat: number; lon: number; dismissed: Record<string, number> };
export function localityKey(a: { country: string; city: string; locality: string }) {
  const s = `${a.country}|${a.city}|${a.locality}`.toLowerCase(); let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
/** A real arrival needs a known previous locality, a different locality key, ≥3 km movement and no recent dismissal (7 days). */
export function detectArrival(prev: ArrivalMemory | null, area: { country: string; city: string; locality: string }, point: { latitude: number; longitude: number }, now: number) {
  const key = localityKey(area);
  const moved = prev ? Math.hypot((point.latitude - prev.lat) * 111, (point.longitude - prev.lon) * 111 * Math.cos(point.latitude * Math.PI / 180)) : 0;
  const dismissedAt = prev?.dismissed[key];
  const arrived = !!prev && !!area.city && prev.key !== key && moved >= 3 && !(dismissedAt && now - dismissedAt < 7 * 86400_000);
  return { arrived, key };
}
