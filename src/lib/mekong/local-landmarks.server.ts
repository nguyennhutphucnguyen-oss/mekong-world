import { eligibleKnowledgeImage, PHYSICAL_TYPES, NON_PHYSICAL_TYPES, photographicFile } from "./knowledge-quality";
import { type CoverTier } from "./cover-selection";
export type LandmarkCover = { id: string; kind: "landmark"; label: string; author: string; url: string; source: string; license: string; licenseUrl: string; tier: CoverTier };
const UA = "MEKONG-WORLD/1.0 (nguyennhutphucnguyen@gmail.com)";
const EXCLUDED = [...NON_PHYSICAL_TYPES, "Q1248784", "Q644371", "Q695850", "Q18691599", "Q15284", "Q2198484", "Q5"]; // airports, air bases, municipalities, humans
const cache = new Map<string, { at: number; value: LandmarkCover[] }>();
const TTL = 6 * 3600_000;
async function getJson(url: string, init?: RequestInit) {
  const {admitKnowledgeProvider} = await import("./knowledge-agent.server");
  await admitKnowledgeProvider(new URL(url).hostname);
  const r = await fetch(url, { ...init, headers: { "User-Agent": UA, Accept: "application/json", ...(init?.headers ?? {}) }, signal: AbortSignal.timeout(8000), redirect: "manual" });
  if (r.status === 429) { const {recordProviderBackoff} = await import("./knowledge-agent.server"); await recordProviderBackoff(new URL(url).hostname, r.headers.get("retry-after")); }
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json() as Promise<any>;
}
async function nearbyItems(lat: number, lon: number, km: number) {
  // Rank inside a bounded subquery, then filter/label: avoids slow label-service scans in dense cities.
  const q = `SELECT ?item ?en ?vi ?img ?links ?dist WHERE { { SELECT ?item ?img ?links ?dist WHERE { SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${lon} ${lat})"^^geo:wktLiteral . bd:serviceParam wikibase:radius "${km}" . bd:serviceParam wikibase:distance ?dist . } ?item wdt:P18 ?img ; wikibase:sitelinks ?links . VALUES ?physical { ${PHYSICAL_TYPES.map(t => `wd:${t}`).join(" ")} } ?item wdt:P31 ?physical . } ORDER BY DESC(?links) LIMIT 40 } FILTER NOT EXISTS { ?item wdt:P585 [] } ${EXCLUDED.map(c => `FILTER NOT EXISTS { ?item wdt:P31 wd:${c} }`).join(" ")} OPTIONAL { ?item rdfs:label ?vi FILTER(lang(?vi)="vi") } OPTIONAL { ?item rdfs:label ?en FILTER(lang(?en)="en") } } ORDER BY DESC(?links) LIMIT 16`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admission = await supabaseAdmin.rpc("claim_reference_provider", {_id: "wikidata"});
  if (admission.error || !admission.data) throw new Error("Wikidata provider busy");
  const d = await getJson(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`);
  return (d.results?.bindings ?? []).map((b: any) => ({ item: String(b.item.value), label: String(b.vi?.value ?? b.en?.value ?? ""), file: decodeURIComponent(String(b.img.value).split("/").pop() ?? ""), dist: Number(b.dist.value) }));
}
export async function licensed(files: string[], mode: "hero" | "documentary" = "hero") {
  if (!files.length) return new Map<string, { url: string; author: string; license: string; licenseUrl: string; source: string; width: number; height: number }>();
  const titles = files.map(f => `File:${f}`).join("|");
  const d = await getJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=1600&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|Restrictions|ImageDescription&titles=${encodeURIComponent(titles)}`);
  const out = new Map<string, { url: string; author: string; license: string; licenseUrl: string; source: string; width: number; height: number }>();
  for (const p of d.query?.pages ?? []) {
    const i = p.imageinfo?.[0]; const m = i?.extmetadata ?? {};
    const license = String(m.LicenseShortName?.value ?? "");
    if (String(m.Restrictions?.value ?? "").trim()) continue;
    if (!i || !eligibleKnowledgeImage({ mime: String(i.mime), width: Number(i.width), height: Number(i.height), license }, mode === "hero")) continue;
    const author = String(m.Artist?.value ?? "").replace(/<[^>]*>/g, "").trim().slice(0, 120) || "Wikimedia Commons contributor";
    out.set(String(p.title).replace(/^File:/, "").replace(/_/g, " "), { url: i.thumburl ?? i.url, author, license, licenseUrl: String(m.LicenseUrl?.value ?? i.descriptionurl), source: i.descriptionurl, width: Number(i.width), height: Number(i.height) });
  }
  return out;
}
/** Genuine, freely licensed landmark photos near a point; empty on provider failure. */
export async function localLandmarkCovers(lat: number, lon: number): Promise<LandmarkCover[]> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`, hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  try {
    // Small radius first keeps dense cities fast; widen to nearby regions only when local results are sparse.
    let items: { item: string; label: string; file: string; dist: number }[] = [];
    for (const km of [2, 10, 50]) {
      if (items.length >= 3) break;
      const found = await nearbyItems(lat, lon, km).catch(() => []);
      items = [...items, ...found.filter((n: { item: string }) => !items.some(i => i.item === n.item))];
    }
    const seen = new Set<string>(); items = items.filter((i: { file: string }) => photographicFile(i.file) && !seen.has(i.file) && !!seen.add(i.file)).slice(0, 20);
    const lic = await licensed(items.map((i: { file: string }) => i.file));
    const value = items.flatMap((i: { item: string; label: string; file: string; dist: number }) => { const l = lic.get(i.file.replace(/_/g, " ")); return l && i.label ? [{ id: i.item, kind: "landmark" as const, label: i.label, url: l.url, author: l.author, license: l.license, licenseUrl: l.licenseUrl, source: l.source, tier: (i.dist <= 10 ? 1 : 2) as CoverTier }] : []; }).slice(0, 8);
    cache.set(key, { at: Date.now(), value });
    return value;
  } catch (e) {
    console.error("landmark covers unavailable", e instanceof Error ? e.message : e);
    return hit?.value ?? [];
  }
}
