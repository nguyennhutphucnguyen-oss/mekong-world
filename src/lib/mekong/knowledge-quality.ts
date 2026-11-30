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
