import { z } from "zod";
import { countryName } from "./countries";
import { licensed } from "./local-landmarks.server";
import { meters, normName } from "./reference-sync.server";
import { countryGuideSchema, excerpt, referencePlaceSchema, SECTION_SOURCES, splitExtract, type CountryGuide, type ReferencePlace, type TextBlock } from "./knowledge";
const UA = "MEKONG-WORLD/1.0 (nguyennhutphucnguyen@gmail.com)";
const memo = new Map<string, { at: number; value: unknown }>();
async function getJson(url: string) {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/sparql-results+json, application/json" }, signal: AbortSignal.timeout(20000), redirect: "manual" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json() as Promise<any>;
}
// Wikidata asks clients to back off on 429; queries run sequentially with one bounded retry.
async function sparql(q: string): Promise<any[]> {
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`;
  try { return (await getJson(url)).results?.bindings ?? []; }
  catch (e) { if (!(e instanceof Error) || !/429|5\d\d|timed out|timeout|abort/i.test(e.message + e.name)) throw e; await new Promise(r => setTimeout(r, 1500)); return (await getJson(url)).results?.bindings ?? []; }
}
const qid = (uri: string) => uri.split("/").pop() ?? "";
// Partial results (a provider failed) expire after an hour so missing sources are retried.
const partial = (v: unknown) => !!v && typeof v === "object" && Array.isArray((v as { unavailable?: unknown }).unavailable) && (v as { unavailable: unknown[] }).unavailable.length > 0;
/** Shared durable cache (service-only table) with in-worker memo; last-good value survives provider failures. */
async function cached<T>(key: string, ttlMs: number, parse: (v: unknown) => T | null, load: () => Promise<T>): Promise<T> {
  const m = memo.get(key); if (m && Date.now() - m.at < Math.min(ttlMs, 3600_000)) { const v = parse(m.value); if (v) return v; }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const row = await supabaseAdmin.from("location_lookup_cache").select("payload,expires_at").eq("cache_key", key).maybeSingle();
  const prev = row.data ? parse(row.data.payload) : null;
  if (prev && row.data && Date.parse(row.data.expires_at) > Date.now()) { memo.set(key, { at: Date.now(), value: prev }); return prev; }
  try {
    const value = await load();
    await supabaseAdmin.from("location_lookup_cache").upsert({ cache_key: key, payload: value as never, expires_at: new Date(Date.now() + (partial(value) ? 3600_000 : ttlMs)).toISOString() });
    memo.set(key, { at: Date.now(), value }); return value;
  } catch (e) { console.error("knowledge source unavailable", key, e instanceof Error ? e.message : e); if (prev) return prev; throw new Error("Source unavailable"); }
}
async function extract(host: string, title: string) {
  const d = await getJson(`https://${host}/w/api.php?action=query&format=json&formatversion=2&prop=extracts&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}`);
  return String(d.query?.pages?.[0]?.extract ?? "");
}
const KIND_TYPES: Record<ReferencePlace["kind"], string[]> = {
  restaurant: ["Q11707"], cafe: ["Q30022"], hotel: ["Q27686", "Q1631129"], attraction: ["Q570116", "Q44539", "Q160742", "Q5393308", "Q22698", "Q330284"],
  heritage: ["Q9259"], nature: ["Q46169", "Q40080", "Q23397", "Q8502"], museum: ["Q33506", "Q207694"],
};
function toRefs(rows: any[], kind: ReferencePlace["kind"], center?: { latitude: number; longitude: number }) {
  return rows.flatMap(b => {
    const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(String(b.loc?.value ?? "")); const name = String(b.label?.value ?? "");
    if (!m || !name || /^Q\d+$/.test(name)) return [];
    const r = referencePlaceSchema.safeParse({ id: qid(b.item.value), name, kind, latitude: Number(m[2]), longitude: Number(m[1]), distance_km: b.dist ? Math.round(Number(b.dist.value) * 10) / 10 : (center ? null : null), image: b.img?.value ? String(b.img.value) : null, source_url: String(b.item.value).replace("http://", "https://") });
    return r.success ? [r.data] : [];
  });
}
const label = (lang: string) => `OPTIONAL { ?item rdfs:label ?l1 FILTER(lang(?l1)="${lang}") } OPTIONAL { ?item rdfs:label ?l2 FILTER(lang(?l2)="en") } BIND(COALESCE(?l1, ?l2) AS ?label)`;
/** Reference places (Wikidata, CC0) within a radius; independent of registered businesses. No ratings exist in this source. */
export async function nearbyReferences(lat: number, lon: number, radiusKm: number, language: string) {
  if (radiusKm <= 10) { const { ensureReferenceCell } = await import("./reference-sync.server"); await ensureReferenceCell(lat, lon).catch(() => undefined); }
  const key = `refs:v4:${lat.toFixed(2)}:${lon.toFixed(2)}:${radiusKm}:${language === "vi" ? "vi" : "en"}`;
  const v = await cached(key, 7 * 86400_000, v => { const r = z.object({ rows: referencePlaceSchema.array(), unavailable: z.array(z.string()) }).safeParse(v); return r.success ? r.data : null; }, async () => {
    const out: ReferencePlace[] = [], unavailable: string[] = [];
    for (const kind of ["attraction", "museum", "nature"] as const) {
      const q = `SELECT ?item ?label ?loc ?dist ?img WHERE { { SELECT ?item ?loc ?dist ?links WHERE { SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${lon} ${lat})"^^geo:wktLiteral . bd:serviceParam wikibase:radius "${radiusKm}" . bd:serviceParam wikibase:distance ?dist . } VALUES ?t { ${KIND_TYPES[kind].map(t => `wd:${t}`).join(" ")} } ?item wdt:P31 ?t ; wikibase:sitelinks ?links . FILTER NOT EXISTS { ?item wdt:P576 [] } FILTER NOT EXISTS { ?item wdt:P5817 wd:Q56556915 } } ORDER BY DESC(?links) ?dist LIMIT 12 } OPTIONAL { ?item wdt:P18 ?img } ${label(language)} }`;
      out.push(...toRefs(await sparql(q).catch(() => { unavailable.push(kind); return []; }), kind));
    }
    const { osmNearby } = await import("./reference-sync.server");
    const osm = await osmNearby(lat, lon, radiusKm * 1000, language).catch((e) => { console.error("OpenStreetMap unavailable", e instanceof Error ? e.message : e); unavailable.push("OpenStreetMap"); return []; });
    if (unavailable.length === 4) throw new Error("Reference sources unavailable");
    // Previously verified, source-linked rows (Wikidata/OSM) survive provider outages.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const dl = radiusKm / 111, dn = dl / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    const saved = await supabaseAdmin.from("reference_places").select("id,name,name_en,kind,latitude,longitude,source_url,wikidata").eq("active", true).is("canonical_ref", null).gte("latitude", lat - dl).lte("latitude", lat + dl).gte("longitude", lon - dn).lte("longitude", lon + dn).limit(200);
    for (const p of saved.data ?? []) {
      const id = p.id.startsWith("wd:") ? p.id.slice(3) : p.id, kind = referencePlaceSchema.shape.kind.safeParse(p.kind);
      const d = meters({ latitude: lat, longitude: lon }, p);
      if (d <= radiusKm * 1000 && !out.some(o => o.id === id || o.id === p.wikidata)) out.push({ id, name: language === "en" && p.name_en ? p.name_en : p.name, kind: kind.success ? kind.data : "attraction", latitude: p.latitude, longitude: p.longitude, distance_km: Math.round(d / 100) / 10, image: null, source_url: p.source_url });
    }
    const wd = out.filter((r, i, a) => a.findIndex(x => x.id === r.id) === i);
    return { rows: [...wd.map(w => ({ ...w, wikidata: "" })), ...osm.filter(o => !wd.some(w => (o.wikidata && o.wikidata === w.id) || (normName(o.name) === normName(w.name) && meters(o, w) <= 75)))].map(({ wikidata: _w, ...r }) => r), unavailable };
  });
  return v.rows;
}
function blocks(map: Map<string, string>, headings: string[], source: TextBlock["source"]): TextBlock[] {
  return headings.flatMap(h => { const t = map.get(h); return t ? [{ heading: h === "__lead" ? "Overview" : h, text: excerpt(t), source }] : []; });
}
/** Country guide from Wikidata (CC0), Wikipedia/Wikivoyage (CC BY-SA 4.0) and Commons (per-file licence). */
export async function countryGuide(code: string): Promise<CountryGuide> {
  return cached(`guide:v3:${code}`, 7 * 86400_000, v => { const r = countryGuideSchema.safeParse(v); return r.success ? r.data : null; }, async () => {
    const unavailable: string[] = [];
    const [fact] = await sparql(`SELECT ?item ?capitalLabel ?pop ?area ?call ?driveLabel ?wp ?wv (GROUP_CONCAT(DISTINCT ?cur;separator="|") AS ?curs) (GROUP_CONCAT(DISTINCT ?langLabel;separator="|") AS ?langs) WHERE { ?item wdt:P297 "${code}" ; wikibase:sitelinks ?links . FILTER NOT EXISTS { ?item wdt:P576 [] } OPTIONAL { ?item wdt:P36 ?capital } OPTIONAL { ?item wdt:P1082 ?pop } OPTIONAL { ?item wdt:P2046 ?area } OPTIONAL { ?item wdt:P474 ?call } OPTIONAL { ?item wdt:P1622 ?drive } OPTIONAL { ?item wdt:P38/wdt:P498 ?cur } OPTIONAL { ?item wdt:P37 ?lang . ?lang rdfs:label ?langLabel FILTER(lang(?langLabel)="en") } OPTIONAL { ?wp schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> } OPTIONAL { ?wv schema:about ?item ; schema:isPartOf <https://en.wikivoyage.org/> } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } GROUP BY ?item ?capitalLabel ?pop ?area ?call ?driveLabel ?wp ?wv ?links ORDER BY DESC(?links) LIMIT 1`).catch(() => []);
    const item = fact ? qid(fact.item.value) : null;
    const wpTitle = fact?.wp ? decodeURIComponent(String(fact.wp.value).split("/wiki/")[1] ?? "") : countryName(code);
    const wvTitle = fact?.wv ? decodeURIComponent(String(fact.wv.value).split("/wiki/")[1] ?? "") : null;
    const [wpText, wvText] = await Promise.all([extract("en.wikipedia.org", wpTitle).catch(() => ""), wvTitle ? extract("en.wikivoyage.org", wvTitle).catch(() => "") : Promise.resolve("")]);
    if (!item) unavailable.push("Wikidata");
    if (!wpText) unavailable.push("Wikipedia"); if (!wvText) unavailable.push("Wikivoyage");
    const wp = splitExtract(wpText), wv = splitExtract(wvText);
    const wpSrc = { name: `Wikipedia — ${wpTitle.replace(/_/g, " ")}`, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(wpTitle)}`, license: "CC BY-SA 4.0" };
    const wvSrc = { name: `Wikivoyage — ${(wvTitle ?? "").replace(/_/g, " ")}`, url: `https://en.wikivoyage.org/wiki/${encodeURIComponent(wvTitle ?? "")}`, license: "CC BY-SA 4.0" };
    const sections: Record<string, TextBlock[]> = {};
    for (const [s, src] of Object.entries(SECTION_SOURCES)) sections[s] = [...blocks(wv, src.voyage, wvSrc), ...blocks(wp, src.wiki, wpSrc)];
    // Travel Care reuses the same extract: keep its topic headings too.
    sections["care"] = blocks(wv, ["Entry requirements", "Visas", "Visa", "Get in", "Get around", "Sleep", "Money", "Talk", "Respect", "Customs", "Connect", "Mobile", "Stay safe", "Stay healthy", "Climate"], wvSrc);
    const heritage = item ? await sparql(`SELECT ?item ?label ?loc ?img ?links WHERE { ?item wdt:P1435 wd:Q9259 ; wdt:P17 wd:${item} ; wikibase:sitelinks ?links . OPTIONAL { ?item wdt:P625 ?loc } OPTIONAL { ?item wdt:P18 ?img } ${label("en")} } ORDER BY DESC(?links) LIMIT 30`).catch(() => { unavailable.push("UNESCO via Wikidata"); return []; }) : [];
    const picked: { id: string; kind: ReferencePlace["kind"] }[] = [];
    if (item) for (const [kind, type] of [["nature", "Q46169"], ["museum", "Q33506"], ["attraction", "Q570116"]] as const) {
      const rows = await sparql(`SELECT ?item WHERE { ?item wdt:P31 wd:${type} ; wdt:P17 wd:${item} ; wikibase:sitelinks ?links . } ORDER BY DESC(?links) LIMIT 15`).catch(() => { unavailable.push(`Wikidata ${kind}`); return []; });
      for (const r of rows) picked.push({ id: qid(r.item.value), kind });
    }
    const detail = picked.length ? await sparql(`SELECT ?item ?label ?loc ?img WHERE { VALUES ?item { ${picked.map(p => `wd:${p.id}`).join(" ")} } ?item wdt:P625 ?loc . OPTIONAL { ?item wdt:P18 ?img } ${label("en")} }`).catch(() => { unavailable.push("Wikidata attraction details"); return []; }) : [];
    const attractionRows = detail.map(d => ({ ...d, kind: picked.find(p => p.id === qid(d.item.value))?.kind ?? "attraction" }));
    if (item && !picked.length) unavailable.push("Wikidata attractions");
    const attractions = [...toRefs(heritage.filter(h => h.loc), "heritage"), ...attractionRows.flatMap(r => toRefs([r], r.kind))].filter((r, i, a) => a.findIndex(x => x.id === r.id) === i);
    const files = [...heritage, ...attractionRows].flatMap(r => r.img ? [decodeURIComponent(String(r.img.value).split("/").pop() ?? "")] : []).filter((f, i, a) => a.indexOf(f) === i).slice(0, 18);
    const lic = await licensed(files).catch(() => new Map());
    const labelByFile = new Map([...heritage, ...attractionRows].flatMap(r => r.img ? [[decodeURIComponent(String(r.img.value).split("/").pop() ?? "").replace(/_/g, " "), String(r.label?.value ?? "")] as const] : []));
    const photos = [...lic.entries()].slice(0, 8).map(([file, l]) => ({ ...l, label: labelByFile.get(file) || file }));
    const ents = async (name: string, q: string) => item ? sparql(q).catch(() => { unavailable.push(name); return []; }) : [];
    const ent = (rows: any[]) => rows.map(r => ({ id: qid(r.item.value), name: String(r.label?.value ?? ""), url: String(r.item.value).replace("http://", "https://") })).filter(e => e.name && !/^Q\d+$/.test(e.name)).filter((e, i, a) => a.findIndex(x => x.id === e.id) === i);
    const cityRows = await ents("Wikidata cities", `SELECT ?item ?label ?loc ?pop WHERE { { SELECT ?item (SAMPLE(?l0) AS ?loc) (MAX(?p0) AS ?pop) WHERE { ?item wdt:P31/wdt:P279? wd:Q515 ; wdt:P17 wd:${item} ; wdt:P625 ?l0 . OPTIONAL { ?item wdt:P1082 ?p0 } FILTER NOT EXISTS { ?item wdt:P576 [] } } GROUP BY ?item ORDER BY DESC(?pop) LIMIT 15 } ${label("en")} }`);
    const cities = cityRows.flatMap(r => { const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(String(r.loc?.value ?? "")); const e = ent([r])[0]; return m && e ? [{ ...e, latitude: Number(m[2]), longitude: Number(m[1]), population: r.pop ? Number(r.pop.value) : null }] : []; }).filter(c => Math.abs(c.latitude) <= 90 && Math.abs(c.longitude) <= 180);
    // Festivals need a recorded place too: country-only claims proved unreliable (e.g. a Colombian festival tagged Vietnam).
    const festivals = ent(await ents("Wikidata festivals", `SELECT ?item ?label WHERE { { SELECT ?item (MAX(?s) AS ?links) WHERE { ?item wdt:P31/wdt:P279? wd:Q132241 ; wdt:P17 wd:${item} ; wdt:P276|wdt:P131 [] ; wikibase:sitelinks ?s . FILTER NOT EXISTS { ?item wdt:P17 ?other FILTER(?other != wd:${item}) } FILTER NOT EXISTS { ?item wdt:P276/wdt:P17 ?o2 FILTER(?o2 != wd:${item}) } } GROUP BY ?item ORDER BY DESC(?links) LIMIT 15 } ${label("en")} }`));
    const dishes = ent(await ents("Wikidata cuisine", `SELECT ?item ?label WHERE { { SELECT ?item (MAX(?s) AS ?links) WHERE { ?item wdt:P31/wdt:P279? wd:Q746549 ; wdt:P495 wd:${item} ; wikibase:sitelinks ?s . } GROUP BY ?item ORDER BY DESC(?links) LIMIT 15 } ${label("en")} }`));
    return {
      country: code, cities, festivals, dishes, checked_at: new Date().toISOString(),
      facts: { capital: fact?.capitalLabel?.value ?? null, population: fact?.pop ? Number(fact.pop.value) : null, area_km2: fact?.area ? Math.round(Number(fact.area.value)) : null, currencies: fact?.curs?.value ? String(fact.curs.value).split("|").filter(Boolean) : [], languages: fact?.langs?.value ? String(fact.langs.value).split("|").filter(Boolean).slice(0, 6) : [], calling_code: fact?.call?.value ?? null, driving_side: fact?.driveLabel?.value ?? null, wikidata: item },
      sections, heritage: heritage.map(h => ({ id: qid(h.item.value), name: String(h.label?.value ?? ""), url: String(h.item.value).replace("http://", "https://") })).filter(h => h.name && !/^Q\d+$/.test(h.name)),
      attractions, photos, unavailable,
    };
  });
}
