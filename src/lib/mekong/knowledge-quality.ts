import { allowedCoverLicense } from "./cover-selection";
export function eligibleKnowledgeImage(i: { mime: string; width: number; height: number; license: string }, hero = false) {
  return ["image/jpeg", "image/png", "image/webp"].includes(i.mime) && i.width >= (hero ? 1000 : 320) && i.height >= 240 && (!hero || i.width >= i.height) && allowedCoverLicense(i.license);
}
export function canonicalEntities<T extends { id: string }>(items: T[]): T[] {
  return [...new Map(items.map(i => [i.id.replace(/^wd:/, ""), i])).values()];
}
export function currentStatement(s: { rank?: string; qualifiers?: Record<string, { datavalue?: { value?: unknown } }[]> }, now: string) {
  if (s.rank === "deprecated") return false;
  const times = (key: string) => (s.qualifiers?.[key] ?? []).flatMap(q => { const v = q.datavalue?.value; return v && typeof v === "object" && "time" in v && typeof v.time === "string" ? [v.time.replace(/^\+/, "")] : []; });
  return !times("P582").some(t => t <= now) && !times("P580").some(t => t > now);
}
export function wikiLanguage(language: string) { return ({ "zh-Hans": "zh", "zh-Hant": "zh", fil: "tl" } as Record<string, string>)[language] ?? language; }

// Explicit physical types, not historical states, people or political events.
export const SCENERY_TYPES = ["Q46169", "Q8502", "Q23397", "Q40080", "Q4421", "Q35509", "Q34038", "Q46831", "Q473972"] as const;
export const PHYSICAL_TYPES = [...SCENERY_TYPES, "Q570116", "Q33506", "Q41176", "Q16970", "Q16560", "Q22698", "Q23413", "Q32815", "Q44539"];
export const NON_PHYSICAL_TYPES = ["Q5", "Q3024240", "Q28171280", "Q178561", "Q198", "Q1656682", "Q43229", "Q4830453"];
export function physicalEntity(types: string[]) { return types.some(t => PHYSICAL_TYPES.includes(t)) && !types.some(t => NON_PHYSICAL_TYPES.includes(t)); }
export function languageScope(s: { qualifiers?: Record<string, unknown[]> }) {
  return ["P518", "P1001", "P131", "P1264"].some(p => (s.qualifiers?.[p]?.length ?? 0) > 0) ? "regional" as const : "official" as const;
}
export function sceneryRecords<T extends { id: string; kind: string }>(items: T[], heritage: { id: string }[]) {
  const ids = new Set(heritage.map(h => h.id));
  return canonicalEntities(items.filter(i => i.kind === "nature" && !ids.has(i.id)));
}
export function languageHeading(section: string, heading: string) {
  const terms: Record<string, string[]> = {
    scenery: ["geography", "géographie", "geografía", "geografia", "geographie", "địa lý", "地理"],
    heritage: ["history", "histoire", "historia", "storia", "geschichte", "lịch sử", "歴史", "历史", "歷史"],
    people: ["demographics", "démographie", "demografía", "demografia", "demografie", "dân cư", "nhân khẩu", "人口", "国籍・人口", "民族", "現代社会"],
    culture: ["culture", "cultura", "kultur", "văn hóa", "文化"],
    cuisine: ["cuisine", "gastronomie", "gastronomía", "gastronomia", "küche", "ẩm thực", "食文化", "料理", "饮食", "飲食"],
    festivals: ["festivals", "fêtes", "festividades", "feiertage", "lễ hội", "祝日", "祝祭日", "伝統行事", "节日", "節日"],
    travel: ["transport", "transporte", "trasporti", "verkehr", "giao thông", "交通"],
  };
  const normalized = heading.toLocaleLowerCase().trim();
  return (terms[section] ?? []).some(t => normalized === t || normalized.startsWith(t + " "));
}

export function photographicFile(file: string) {
  return !/(?:^|[ _-])(satellite|map|locator|flag|logo|painting|drawing|coat.of.arms)(?:[ _.-]|$)/i.test(file);
}

/** One shared revision for every stored guide component; bump when any validation rule changes. */
export const KNOWLEDGE_REVISION = "v7";
const PEOPLE_EXCLUDED = /^(talk|languages?|language and dialects|phrasebook)$/i;
type GuideLike = {
  version: string; sections: Record<string, { heading: string; text: string }[]>;
  heritage: { id: string }[]; attractions: { id: string; kind: string }[];
  photos: { url: string; entity_id?: string | undefined }[]; cities: { id: string }[]; festivals: { id: string }[]; dishes: { id: string }[];
  cover?: { url: string } | null;
};
/** Applies the current rules to any stored guide, whatever revision wrote it, so legacy records never bypass validation.
 * Nothing valid is deleted: invalid associations are withheld from the returned copy only. */
export function revalidateGuide<T extends GuideLike>(g: T): T & { stale: boolean } {
  const heritageIds = new Set(g.heritage.map(h => h.id.replace(/^wd:/, "")));
  const fileOf = (url: string) => decodeURIComponent(url.split("/").pop() ?? "").replace(/^\d+px-/, "");
  const photos = [...new Map(g.photos.filter(p => photographicFile(fileOf(p.url))).map(p => [p.url, p])).values()];
  const sections = { ...g.sections, people: (g.sections["people"] ?? []).filter(b => !PEOPLE_EXCLUDED.test(b.heading.trim())) };
  return {
    ...g, sections, photos,
    heritage: canonicalEntities(g.heritage),
    attractions: canonicalEntities(g.attractions.filter(a => a.kind !== "heritage" && !heritageIds.has(a.id))),
    cities: canonicalEntities(g.cities), festivals: canonicalEntities(g.festivals), dishes: canonicalEntities(g.dishes),
    cover: g.cover && photographicFile(fileOf(g.cover.url)) ? g.cover : null,
    stale: g.version !== KNOWLEDGE_REVISION,
  } as T & { stale: boolean };
}
/** Preferred-rank P37 claims are the national languages when any exist; everything else is regional/recognised. */
export function splitLanguageClaims<C extends { rank?: string; qualifiers?: Record<string, unknown[]> }>(claims: C[]) {
  const preferred = claims.some(c => c.rank === "preferred");
  const official = claims.filter(c => preferred ? c.rank === "preferred" : languageScope(c) === "official");
  return { official, regional: claims.filter(c => !official.includes(c)) };
}
export type EventStatus = "upcoming" | "ongoing" | "past" | "cancelled" | "postponed" | "annual" | "undated";
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** Status from source-stated dates only; recurring "D Month" occurrences resolve to the next date. */
export function eventStatus(e: { start: string | null; end: string | null; recurring: string | null; source_status: "cancelled" | "postponed" | null }, now = new Date()): { status: EventStatus; next: string | null } {
  if (e.source_status) return { status: e.source_status, next: null };
  const day = now.toISOString().slice(0, 10);
  if (e.start) {
    const start = e.start.slice(0, 10), end = (e.end ?? e.start).slice(0, 10);
    return { status: day < start ? "upcoming" : day <= end ? "ongoing" : "past", next: day < start ? start : null };
  }
  const m = e.recurring ? /^(\d{1,2}) ([a-z]+)$/i.exec(e.recurring.trim()) ?? /^([a-z]+) (\d{1,2})$/i.exec(e.recurring.trim()) : null;
  if (m) {
    const [d, mon] = /^\d/.test(m[1] ?? "") ? [Number(m[1]), m[2]] : [Number(m[2]), m[1]];
    const month = MONTHS.indexOf((mon ?? "").toLowerCase());
    if (month >= 0 && d >= 1 && d <= 31) {
      let year = now.getUTCFullYear(), date = new Date(Date.UTC(year, month, d)).toISOString().slice(0, 10);
      if (date === day) return { status: "ongoing", next: date };
      if (date < day) date = new Date(Date.UTC(++year, month, d)).toISOString().slice(0, 10);
      return { status: "upcoming", next: date };
    }
  }
  return { status: e.recurring ? "annual" : "undated", next: null };
}
/** One cover per country: the most widely documented landmark with a landscape hero-quality photo, then national imagery. */
export function selectCover<P extends { entity_id?: string | undefined; width?: number | undefined; height?: number | undefined; url: string }>(photos: P[], landmarks: { id: string; weight: number }[], countryId: string | null): P | null {
  const hero = (p: P) => (p.width ?? 0) >= 1000 && (p.width ?? 0) > (p.height ?? 0);
  for (const l of [...landmarks].sort((a, b) => b.weight - a.weight)) { const p = photos.find(x => x.entity_id === l.id && hero(x)); if (p) return p; }
  return photos.find(p => p.entity_id === countryId && hero(p)) ?? null;
}
