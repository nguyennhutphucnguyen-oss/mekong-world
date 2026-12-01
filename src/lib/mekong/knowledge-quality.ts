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
