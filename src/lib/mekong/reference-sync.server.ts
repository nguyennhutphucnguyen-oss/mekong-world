/** On-demand worldwide reference places: Wikidata (CC0) + OpenStreetMap (ODbL), persisted once per ~5 km cell. Never invents coordinates. */
const UA = "MEKONG-WORLD/1.0 (nguyennhutphucnguyen@gmail.com)";
const WD_TYPES = ["Q570116", "Q44539", "Q160742", "Q5393308", "Q22698", "Q330284", "Q9259", "Q46169", "Q40080", "Q23397", "Q8502", "Q33506", "Q207694"];
export const cellKey = (lat: number, lon: number) => `${(Math.round(lat * 20) / 20).toFixed(2)}:${(Math.round(lon * 20) / 20).toFixed(2)}`;
export const normName = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const meters = (a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) => Math.hypot((a.latitude - b.latitude) * 111320, (a.longitude - b.longitude) * 111320 * Math.cos((a.latitude * Math.PI) / 180));
type Row = { id: string; source: "wikidata" | "openstreetmap"; name: string; name_en: string; kind: string; latitude: number; longitude: number; country_code: string; wikidata: string; source_url: string; license: string; canonical_ref: string | null };
async function req(url: string, init?: RequestInit) {
  const r = await fetch(url, { ...init, headers: { "User-Agent": UA, Accept: "application/json", ...(init?.headers ?? {}) }, signal: AbortSignal.timeout(12000), redirect: "manual" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json() as Promise<any>;
}
const valid = (la: number, lo: number) => Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 && !(la === 0 && lo === 0);
export function parseWikidata(bindings: any[]): Row[] {
  return bindings.flatMap((b) => {
    const m = /Point\(([-\d.eE]+) ([-\d.eE]+)\)/.exec(String(b.loc?.value ?? "")); const q = String(b.item?.value ?? "").split("/").pop() ?? "";
    const name = String(b.label?.value ?? "").slice(0, 200); const en = String(b.en?.value ?? "").slice(0, 200);
    if (!m || !/^Q\d+$/.test(q) || !name || /^Q\d+$/.test(name)) return [];
    const la = Number(m[2]), lo = Number(m[1]); if (!valid(la, lo)) return [];
    return [{ id: `wd:${q}`, source: "wikidata", name, name_en: en, kind: /Q33506|Q207694/.test(String(b.t?.value)) ? "museum" : /Q9259/.test(String(b.t?.value)) ? "heritage" : /Q46169|Q40080|Q23397|Q8502/.test(String(b.t?.value)) ? "nature" : "attraction", latitude: la, longitude: lo, country_code: /^[A-Z]{2}$/.test(String(b.cc?.value ?? "")) ? String(b.cc.value) : "", wikidata: q, source_url: `https://www.wikidata.org/wiki/${q}`, license: "CC0-1.0", canonical_ref: null }];
  });
}
export function parseOverpass(elements: any[]): Row[] {
  return elements.flatMap((e) => {
    const t = e.tags ?? {}; const name = String(t.name ?? "").slice(0, 200);
    const la = Number(e.lat ?? e.center?.lat), lo = Number(e.lon ?? e.center?.lon);
    if (!name || !["node", "way", "relation"].includes(e.type) || !Number.isInteger(e.id) || !valid(la, lo)) return [];
    if (t.disused || t.abandoned || t["demolished"]) return [];
    const wd = /^Q\d+$/.test(String(t.wikidata ?? "")) ? String(t.wikidata) : "";
    return [{ id: `osm:${String(e.type)[0]}${e.id}`, source: "openstreetmap", name, name_en: String(t["name:en"] ?? "").slice(0, 200), kind: t.tourism === "museum" ? "museum" : t.historic ? "heritage" : "attraction", latitude: la, longitude: lo, country_code: "", wikidata: wd, source_url: `https://www.openstreetmap.org/${e.type}/${e.id}`, license: "ODbL-1.0", canonical_ref: null }];
  });
}
/** Canonical dedupe: same Wikidata item, or same normalized name within 75 m, points at the existing canonical row. */
export function dedupe(fresh: Row[], existing: Row[]): Row[] {
  const known = [...existing.filter((r) => !r.canonical_ref)], out: Row[] = [], ids = new Set(existing.map((r) => r.id));
  for (const r of [...fresh.filter((x) => x.source === "wikidata"), ...fresh.filter((x) => x.source === "openstreetmap")]) {
    if (ids.has(r.id)) continue; ids.add(r.id);
    const dup = known.find((k) => (r.wikidata && k.wikidata === r.wikidata) || (normName(k.name) === normName(r.name) && meters(k, r) <= 75) || (r.name_en && normName(k.name_en) === normName(r.name_en) && meters(k, r) <= 75));
    const row = { ...r, canonical_ref: dup ? dup.id : null }; out.push(row); if (!dup) known.push(row);
  }
  return out;
}
async function wikidata(lat: number, lon: number) {
  const q = `SELECT ?item ?label ?en ?loc ?t WHERE { { SELECT ?item ?loc ?t WHERE { SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${lon} ${lat})"^^geo:wktLiteral . bd:serviceParam wikibase:radius "10" . } VALUES ?t { ${WD_TYPES.map((t) => `wd:${t}`).join(" ")} } ?item wdt:P31 ?t . } LIMIT 120 } FILTER NOT EXISTS { ?item wdt:P576 [] } OPTIONAL { ?item rdfs:label ?vi FILTER(lang(?vi)="vi") } OPTIONAL { ?item rdfs:label ?en FILTER(lang(?en)="en") } BIND(COALESCE(?vi, ?en) AS ?label) }`;
  return parseWikidata((await req(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`, { headers: { Accept: "application/sparql-results+json" } })).results?.bindings ?? []);
}
const OVERPASS = ["maps.mail.ru/osm/tools/overpass/api", "overpass-api.de/api", "overpass.private.coffee/api"];
/** Public Overpass instances are frequently at capacity; try each once. */
async function overpassQuery(q: string): Promise<any[]> {
  let last: unknown = new Error("Overpass unavailable");
  for (const host of OVERPASS) {
    try { return (await req(`https://${host}/interpreter`, { method: "POST", body: new URLSearchParams({ data: q }), headers: { "Content-Type": "application/x-www-form-urlencoded" } })).elements ?? []; } catch (e) { last = e; }
  }
  throw last;
}
/** Named OSM non-commercial attractions, heritage and nature near a point (ODbL); only real tagged coordinates. Results are cached by the caller. */
export async function osmNearby(lat: number, lon: number, radiusM: number, language: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  let gate = await db.rpc("claim_reference_provider", { _id: "overpass" });
  if (gate.data !== true && !gate.error) { await new Promise((r) => setTimeout(r, 2100)); gate = await db.rpc("claim_reference_provider", { _id: "overpass" }); }
  if (gate.error || gate.data !== true) throw new Error("Overpass rate limited");
  const a = `(around:${Math.min(radiusM, 10000)},${lat},${lon})["name"]`;
  const els = await overpassQuery(`[out:json][timeout:15];(nwr${a}["tourism"~"^(attraction|museum|viewpoint)$"];nwr${a}["historic"~"^(monument|memorial|temple|castle|archaeological_site|ruins)$"];nwr${a}["natural"~"^(peak|waterfall|beach|cave_entrance)$"];);out center 80;`);
  // Commercial venues (restaurants, cafes, hotels) come only from approved registered partners, never external imports.
  type K = "museum" | "heritage" | "nature" | "attraction";
  return els.flatMap((e) => {
    const t = e.tags ?? {}, la = Number(e.lat ?? e.center?.lat), lo = Number(e.lon ?? e.center?.lon);
    const name = String((language !== "en" && t[`name:${language}`]) || t.name || "").slice(0, 200);
    if (!name || !Number.isInteger(e.id) || !["node", "way", "relation"].includes(e.type) || !valid(la, lo)) return [];
    if (t.amenity || t.shop || /hotel|guest_house|hostel|motel/.test(String(t.tourism))) return [];
    const kind: K = t.tourism === "museum" ? "museum" : t.historic ? "heritage" : t.natural ? "nature" : "attraction";
    return [{ id: `osm:${String(e.type)[0]}${e.id}`, name, kind, latitude: la, longitude: lo, distance_km: Math.round(meters({ latitude: lat, longitude: lon }, { latitude: la, longitude: lo }) / 100) / 10, image: null as string | null, source_url: `https://www.openstreetmap.org/${e.type}/${e.id}`, wikidata: /^Q\d+$/.test(String(t.wikidata ?? "")) ? String(t.wikidata) : "" }];
  }).sort((x, y) => x.distance_km - y.distance_km);
}
async function overpass(lat: number, lon: number) {
  const q = `[out:json][timeout:10];(nwr(around:10000,${lat},${lon})["name"]["tourism"~"^(attraction|museum|viewpoint)$"];nwr(around:10000,${lat},${lon})["name"]["historic"~"^(monument|memorial|temple|castle|archaeological_site|ruins)$"];);out center 120;`;
  return parseOverpass(await overpassQuery(q));
}
/** Idempotent; one claimed fetch per cell per 30 days, provider spacing enforced in the database. Failures never block check-ins. */
export async function ensureReferenceCell(lat: number, lon: number): Promise<{ status: string; inserted: number }> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const cell = cellKey(lat, lon);
  const claim = await db.rpc("claim_reference_cell", { _cell: cell });
  if (claim.error || claim.data !== true) return { status: "cached", inserted: 0 };
  const [clat, clon] = cell.split(":").map(Number) as [number, number];
  const got: Row[] = []; const failed: string[] = []; let wdn = 0, osn = 0;
  for (const [id, fn] of [["wikidata", wikidata], ["overpass", overpass]] as const) {
    const ok = await db.rpc("claim_reference_provider", { _id: id });
    if (ok.error || ok.data !== true) { failed.push(id); continue; }
    try { const rows = await fn(clat, clon); got.push(...rows); if (id === "wikidata") wdn = rows.length; else osn = rows.length; }
    catch (e) { failed.push(id); console.error("reference source unavailable", id, e instanceof Error ? e.message : e); }
  }
  const d = 0.12;
  const ex = await db.from("reference_places").select("id,source,name,name_en,kind,latitude,longitude,country_code,wikidata,source_url,license,canonical_ref").gte("latitude", clat - d).lte("latitude", clat + d).gte("longitude", clon - d).lte("longitude", clon + d).limit(2000);
  const rows = dedupe(got, (ex.data ?? []) as Row[]);
  let inserted = 0;
  if (rows.length) {
    const ins = await db.from("reference_places").upsert(rows, { onConflict: "id", ignoreDuplicates: true }).select("id");
    if (ins.error) { console.error("reference insert", ins.error.message); failed.push("insert"); } else inserted = ins.data?.length ?? 0;
  }
  const status = failed.length ? "partial" : "ok";
  await db.from("reference_sync_cells").update({ checked_at: new Date().toISOString(), expires_at: new Date(Date.now() + (failed.length ? 3600_000 : 30 * 86400_000)).toISOString(), lease_until: null, wikidata_rows: wdn, osm_rows: osn, status }).eq("cell", cell);
  return { status, inserted };
}
