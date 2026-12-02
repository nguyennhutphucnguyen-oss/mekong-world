/** First-level areas per country, from public/geo/regions/<CC>.json (countries-states-cities-database, ODbL; Vietnam uses the 2025 34-unit list). */
export type Region = { c: string; n: string; vi?: string; la: number; lo: number };
const cache = new Map<string, Promise<Region[]>>();
export function loadRegions(country: string): Promise<Region[]> {
  if (!/^[A-Z]{2}$/.test(country)) return Promise.resolve([]);
  let p = cache.get(country);
  if (!p) { p = fetch(`/geo/regions/${country}.json`).then(r => (r.ok ? r.json() as Promise<Region[]> : [])).catch(() => { cache.delete(country); return []; }); cache.set(country, p); }
  return p;
}
export const foldArea = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/^(tinh|thanh pho|tp\.?|province of|state of)\s+/, "").replace(/\s+(province|state|region|city)$/, "").trim();
export const regionName = (r: Region, language: string) => (language === "vi" && r.vi) || r.n;
/** Match a reverse-geocoded state/province name to the catalog entry. */
export function matchRegion(list: Region[], name: string): Region | null {
  const f = foldArea(name); if (!f) return null;
  return list.find(r => foldArea(r.n) === f || (r.vi && foldArea(r.vi) === f)) ?? list.find(r => foldArea(r.n).includes(f) || f.includes(foldArea(r.n))) ?? null;
}
export function searchRegions(list: Region[], q: string, language: string) {
  const f = foldArea(q);
  return list.filter(r => !f || foldArea(r.n).includes(f) || (!!r.vi && foldArea(r.vi).includes(f))).sort((a, b) => regionName(a, language).localeCompare(regionName(b, language), language));
}
