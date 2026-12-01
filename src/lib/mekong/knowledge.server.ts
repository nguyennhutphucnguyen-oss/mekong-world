import { z } from "zod";
import { COUNTRY_CODES } from "./countries";
import { canonicalEntities, currentStatement, wikiLanguage, SCENERY_TYPES, physicalEntity, languageScope, languageHeading, photographicFile } from "./knowledge-quality";
import { resolveLanguage } from "./languages";
import { licensed } from "./local-landmarks.server";
import { meters, normName } from "./reference-sync.server";
import { countryGuideSchema, excerpt, referencePlaceSchema, SECTION_SOURCES, splitExtract, type CountryGuide, type ReferencePlace, type TextBlock } from "./knowledge";
const UA = "MEKONG-WORLD/1.0 (nguyennhutphucnguyen@gmail.com)";
const flights = new Map<string, Promise<unknown>>();
const memo = new Map<string, { at: number; value: unknown }>();
async function getJson(url: string) {
  const {admitKnowledgeProvider} = await import("./knowledge-agent.server");
  await admitKnowledgeProvider(new URL(url).hostname);
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/sparql-results+json, application/json" }, signal: AbortSignal.timeout(20000), redirect: "manual" });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${new URL(url).hostname}`);
  return r.json() as Promise<any>;
}
// Wikidata asks clients to back off on 429; queries run sequentially with one bounded retry.
async function sparql(q: string): Promise<any[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let gate = await supabaseAdmin.rpc("claim_reference_provider", { _id: "wikidata" });
  if (gate.data !== true) { await new Promise(r => setTimeout(r, 2100)); gate = await supabaseAdmin.rpc("claim_reference_provider", { _id: "wikidata" }); }
  if (gate.error || gate.data !== true) throw new Error("Wikidata provider busy; retry later");
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`;
  try { return (await getJson(url)).results?.bindings ?? []; }
  catch (e) { if (!(e instanceof Error) || !/429|5\d\d|timed out|timeout|abort/i.test(e.message + e.name)) throw e; await new Promise(r => setTimeout(r, 1500)); return (await getJson(url)).results?.bindings ?? []; }
}
const qid = (uri: string) => uri.split("/").pop() ?? "";
// Partial results (a provider failed) expire after an hour so missing sources are retried.
const translationMissing = (v: unknown) => !!v && typeof v === "object" && "translation_status" in v && v.translation_status === "unavailable";
const partial = (v: unknown) => !!v && typeof v === "object" && Array.isArray((v as { unavailable?: unknown }).unavailable) && (v as { unavailable: unknown[] }).unavailable.length > 0;
/** Shared durable cache (service-only table) with in-worker memo; last-good value survives provider failures. */
async function cached<T>(key: string, ttlMs: number, parse: (v: unknown) => T | null, load: () => Promise<T>): Promise<T> {
  const m = memo.get(key); if (m && Date.now() - m.at < Math.min(ttlMs, translationMissing(m.value) ? 60_000 : 3600_000)) { const v = parse(m.value); if (v) return v; }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const row = await supabaseAdmin.from("location_lookup_cache").select("payload,expires_at").eq("cache_key", key).maybeSingle();
  let prev = row.data ? parse(row.data.payload) : null;
  if (!prev && key.startsWith("guide:v6:")) {
    const legacy = await supabaseAdmin.from("location_lookup_cache").select("payload").eq("cache_key", key.replace("guide:v6:", "guide:v4:")).maybeSingle();
    prev = legacy.data ? parse(legacy.data.payload) : null;
  }
  if (prev && row.data && Date.parse(row.data.expires_at) > Date.now()) { memo.set(key, { at: Date.now(), value: prev }); return prev; }
  try {
    const running = flights.get(key);
    if (running) return await running as T;
    const promise = load(); flights.set(key, promise);
    let value: T; try { value = await promise; } finally { flights.delete(key); }
    // A partial outage may add valid records but may never erase last-good content.
    if (prev && partial(value) && /^guide:v[456]:/.test(key)) { const oldGuide = parseGuide(prev), newGuide = parseGuide(value); if (oldGuide && newGuide) value = mergeGuide(oldGuide, newGuide) as T; }
    await supabaseAdmin.from("location_lookup_cache").upsert({ cache_key: key, payload: value as never, expires_at: new Date(Date.now() + (translationMissing(value) ? 60_000 : partial(value) ? 3600_000 : ttlMs)).toISOString() });
    memo.set(key, { at: Date.now(), value }); return value;
  } catch (e) { console.error("knowledge source unavailable", key, e instanceof Error ? e.message : e); if (prev) return prev; throw new Error("Source unavailable"); }
}
async function extract(host: string, title: string) {
  return cached(`knowledge:extract:${host}:${title}`, 7 * 86400_000, v => typeof v === "string" && v.trim() ? v : null, async () => {
    const d = await getJson(`https://${host}/w/api.php?action=query&format=json&formatversion=2&prop=extracts&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}`);
    const text = String(d.query?.pages?.[0]?.extract ?? "");
    if (!text.trim()) throw new Error(`No extract ${host}`);
    return text;
  });
}
const KIND_TYPES: Record<ReferencePlace["kind"], string[]> = {
  restaurant: ["Q11707"], cafe: ["Q30022"], hotel: ["Q27686", "Q1631129"], attraction: ["Q570116", "Q44539", "Q160742", "Q5393308", "Q22698", "Q330284"],
  heritage: ["Q9259"], nature: [...SCENERY_TYPES], museum: ["Q33506", "Q207694"],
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

export const KNOWLEDGE_VERSION = "v6";
type Claim = { rank?: string; qualifiers?: Record<string, { datavalue?: { value?: unknown } }[]>; mainsnak?: { datavalue?: { value?: unknown } } };
type Entity = { id: string; labels?: Record<string, { value: string }>; descriptions?: Record<string, { value: string }>; claims?: Record<string, Claim[]>; sitelinks?: Record<string, { title: string }> };
function statements(e: Entity, p: string) { return (e.claims?.[p] ?? []).filter(c => currentStatement(c, new Date().toISOString())); }
function values(e: Entity, p: string): unknown[] { return statements(e, p).flatMap(c => c.mainsnak?.datavalue ? [c.mainsnak.datavalue.value] : []); }
function ids(e: Entity, p: string) { return values(e, p).flatMap(v => v && typeof v === "object" && "id" in v && typeof v.id === "string" ? [v.id] : []); }
function str(e: Entity, p: string) { return values(e, p).find((v): v is string => typeof v === "string") ?? null; }
function amount(e: Entity, p: string) { const rows = statements(e, p); const v = (rows.find(c => c.rank === "preferred") ?? rows[0])?.mainsnak?.datavalue?.value; return v && typeof v === "object" && "amount" in v && Number.isFinite(Number(v.amount)) ? Number(v.amount) : null; }
function point(e: Entity) { const v = values(e, "P625")[0]; if (!v || typeof v !== "object" || !("latitude" in v) || !("longitude" in v)) return null; const latitude = Number(v.latitude), longitude = Number(v.longitude); return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null; }
async function entities(list: string[], language = "en"): Promise<Record<string, Entity>> {
  const result: Record<string, Entity> = {};
  const unique = [...new Set(list)].filter(id => /^Q\d+$/.test(id));
  for (let n = 0; n < unique.length; n += 50) {
    const batch = unique.slice(n, n + 50);
    const rows = await cached<Record<string, Entity>>(`knowledge:entities:${wikiLanguage(language)}:${batch.join("|")}`, 7 * 86400_000, v => {
      if (!v || typeof v !== "object" || Array.isArray(v)) return null;
      const entries = Object.entries(v);
      if (!entries.length || entries.some(([id,e]) => !/^Q\d+$/.test(id) || !e || typeof e !== "object" || !("id" in e) || e.id !== id)) return null;
      return v as Record<string, Entity>;
    }, async () => {
      const d = await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels|descriptions|sitelinks&languages=${wikiLanguage(language)}|en&ids=${batch.join("|")}`);
      if (!d.entities || !Object.keys(d.entities).length) throw new Error("Wikidata entity batch unavailable");
      return d.entities;
    });
    Object.assign(result, rows);
  }
  return result;
}
const parseGuide = (v: unknown) => { const r = countryGuideSchema.safeParse(v); return r.success ? r.data : null; };
function mergeGuide(old: CountryGuide, next: CountryGuide): CountryGuide {
  const sections = { ...old.sections, ...Object.fromEntries(Object.entries(next.sections).filter(([, b]) => b.length)) };
  return { ...next, sections, photos: canonicalEntities([...old.photos.map(p => ({...p, id: p.url})), ...next.photos.map(p => ({...p, id: p.url}))]).map(({id: _id, ...p}) => p), heritage: canonicalEntities([...old.heritage, ...next.heritage]), attractions: canonicalEntities([...old.attractions, ...next.attractions]), cities: canonicalEntities([...old.cities, ...next.cities]), festivals: canonicalEntities([...old.festivals, ...next.festivals]), dishes: canonicalEntities([...old.dishes, ...next.dishes]) };
}
/** All ISO territories share one bounded country-identity lookup. No per-country mappings. */
export async function countryCatalog() {
  return cached("knowledge:catalog:v4", 30 * 86400_000, v => { const r = z.array(z.object({ code: z.string(), id: z.string() })).safeParse(v); return r.success ? r.data : null; }, async () => {
    const rows = await sparql(`SELECT ?code ?item ?links WHERE { ?item wdt:P297 ?code ; wikibase:sitelinks ?links . FILTER NOT EXISTS { ?item wdt:P576 [] } } ORDER BY DESC(?links)`);
    const out = new Map<string, { code: string; id: string }>();
    for (const r of rows) { const code = String(r.code?.value ?? ""), id = qid(String(r.item?.value ?? "")); if (COUNTRY_CODES.includes(code) && /^Q\d+$/.test(id) && !out.has(code)) out.set(code, { code, id }); }
    if (!out.size) throw new Error("Wikidata country catalog unavailable");
    return [...out.values()];
  });
}
function candidateQuery(country: string) {
  const groups = [
    ...SCENERY_TYPES.map(type => `?item wdt:P31 wd:${type} ; wdt:P17 wd:${country} ; wdt:P625 [] ; wdt:P18 [] . BIND("nature" AS ?kind)`),
    `?item wdt:P1435 wd:Q9259 ; wdt:P757 [] ; wdt:P17 wd:${country} . BIND("heritage" AS ?kind)`,
    ...[["museum","Q33506"],["attraction","Q570116"],["city","Q515"],["festival","Q132241"]].map(([kind,type]) => `?item wdt:P31 wd:${type} ; wdt:P17 wd:${country} . BIND("${kind}" AS ?kind)`),
    `?item wdt:P31 wd:Q746549 ; wdt:P495 wd:${country} . BIND("dish" AS ?kind)`
  ];
  return `SELECT DISTINCT ?item ?kind WHERE { ${groups.map(g => `{ SELECT DISTINCT ?item ?kind WHERE { ${g} } LIMIT ${g.includes('BIND("nature"') ? 3 : 24} }`).join(" UNION ")} }`;
}
/** Two SPARQL requests on a cold catalog, one on a warm catalog; bounded entity API batches handle multivalues. */
export async function countryGuide(code: string, basic = false): Promise<CountryGuide> {
  return cached(`guide:v6:${code}:${basic ? "basic" : "full"}`, 7 * 86400_000, parseGuide, async () => {
    const unavailable: string[] = [];
    const identity = (await countryCatalog()).find(c => c.code === code); if (!identity) throw new Error("No country identity available");
    const item = identity.id, country = (await entities([item]))[item]; if (!country) throw new Error("Country entity unavailable");
    const relatedIds = [...ids(country, "P36"), ...ids(country, "P38"), ...ids(country, "P37"), ...ids(country, "P1622")];
    const related = await entities(relatedIds).catch(() => { unavailable.push("Wikidata facts labels"); return {} as Record<string, Entity>; });
    const name = (id: string) => related[id]?.labels?.["en"]?.value ?? null;
    const title = (site: string) => country.sitelinks?.[site]?.title ?? null;
    const wpTitle = title("enwiki"), wvTitle = title("enwikivoyage");
    const texts = basic ? ["", ""] : await Promise.all([wpTitle ? extract("en.wikipedia.org", wpTitle).catch(e => { unavailable.push(`Wikipedia: ${e.message}`); return ""; }) : Promise.resolve(""), wvTitle ? extract("en.wikivoyage.org", wvTitle).catch(e => { unavailable.push(`Wikivoyage: ${e.message}`); return ""; }) : Promise.resolve("")]);
    const wp = splitExtract(texts[0] ?? ""), wv = splitExtract(texts[1] ?? "");
    const sections: Record<string, TextBlock[]> = {};
    const source = (host: string, t: string | null) => ({ name: host.includes("wikivoyage") ? "Wikivoyage" : "Wikipedia", url: `https://${host}/wiki/${encodeURIComponent(t ?? "")}`, license: "CC BY-SA 4.0" });
    for (const [s, src] of Object.entries(SECTION_SOURCES)) sections[s] = [...blocks(wv, src.voyage, source("en.wikivoyage.org", wvTitle)), ...blocks(wp, src.wiki, source("en.wikipedia.org", wpTitle))];
    if (!sections["overview"]?.length) sections["overview"] = blocks(wp, ["__lead"], source("en.wikipedia.org", wpTitle));
    sections["care"] = blocks(wv, ["Entry requirements", "Visas", "Visa", "Get in", "Get around", "Sleep", "Money", "Talk", "Respect", "Customs", "Connect", "Mobile", "Stay safe", "Stay healthy", "Climate"], source("en.wikivoyage.org", wvTitle));
    let candidates: { id: string; kind: string }[] = basic ? [] : (await sparql(candidateQuery(item)).catch(e => { unavailable.push(`Wikidata enrichment: ${e.message}`); return []; })).map(r => ({ id: qid(String(r.item.value)), kind: String(r.kind.value) }));
    if (!basic && !candidates.length && unavailable.length) {
      const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
      const prior = await db.from("location_lookup_cache").select("payload").in("cache_key", [`guide:v5:${code}:full`, `guide:v4:${code}:full`, `guide:v3:${code}`, `guide:v2:${code}`, `guide:v1:${code}`]).limit(3);
      for (const r of prior.data ?? []) { const g = parseGuide(r.payload); if (g) candidates.push(...g.attractions.map(a => ({id:a.id,kind:a.kind})), ...g.heritage.map(h => ({id:h.id,kind:"heritage"})), ...g.cities.map(c => ({id:c.id,kind:"city"})), ...g.festivals.map(f => ({id:f.id,kind:"festival"})), ...g.dishes.map(d => ({id:d.id,kind:"dish"}))); }
      candidates = canonicalEntities(candidates);
    }
    const priority = ["heritage", "nature", "dish", "festival", "city", "attraction", "museum"];
    candidates = canonicalEntities(candidates.sort((a,b) => priority.indexOf(b.kind) - priority.indexOf(a.kind))).sort((a,b) => priority.indexOf(a.kind) - priority.indexOf(b.kind)).filter((c,i,all) => all.slice(0,i).filter(x => x.kind === c.kind).length < (c.kind === "heritage" ? 30 : 12));
    const details = await entities(candidates.map(c => c.id)).catch(e => { unavailable.push(`Wikidata entity details: ${e.message}`); return {} as Record<string, Entity>; });
    const heritage: CountryGuide["heritage"] = [], attractions: ReferencePlace[] = [], cities: CountryGuide["cities"] = [], festivals: CountryGuide["festivals"] = [], dishes: CountryGuide["dishes"] = [];
    const images: { id: string; file: string; label: string; hero: boolean }[] = [];
    for (const p of ["P948", "P18"]) for (const file of values(country, p)) if (typeof file === "string") images.push({id: item, file, label: country.labels?.["en"]?.value ?? code, hero: p === "P948"});
    for (const c of candidates) {
      const e = details[c.id], n = e?.labels?.["en"]?.value; if (!e || !n || !ids(e, c.kind === "dish" ? "P495" : "P17").includes(item) || ids(e, "P31").some(t => ["Q11707", "Q30022", "Q27686", "Q1631129", "Q4830453"].includes(t))) continue;
      const row = { id: c.id, name: n, url: `https://www.wikidata.org/wiki/${c.id}` }, pos = point(e);
      if (c.kind === "heritage") { const unesco = str(e, "P757"); if (ids(e, "P1435").includes("Q9259") && unesco && /^\d+$/.test(unesco)) heritage.push({...row, unesco_url: `https://whc.unesco.org/en/list/${unesco}`}); else continue; }
      if (["attraction", "nature", "museum"].includes(c.kind) && pos) attractions.push({ id: c.id, name: n, kind: c.kind as ReferencePlace["kind"], ...pos, distance_km: null, image: null, source_url: row.url });
      if (c.kind === "city" && pos) cities.push({...row, ...pos, population: amount(e, "P1082")});
      if (c.kind === "festival") festivals.push(row); if (c.kind === "dish") dishes.push(row);
      for (const file of (c.kind === "nature" && !physicalEntity(ids(e, "P31")) ? [] : values(e, "P18"))) if (typeof file === "string") images.push({ id: c.id, file, label: n, hero: false });
    }
    let photos: CountryGuide["photos"] = [];
    if (!basic) {
      const selected = images.filter(r => photographicFile(r.file)).filter((r, i, a) => a.findIndex(x => x.id === r.id && x.file === r.file) === i).slice(0, 48);
      const licenses = await licensed([...new Set(selected.map(i => i.file))], "documentary").catch(e => { unavailable.push(`Wikimedia Commons: ${e.message}`); return new Map(); });
      photos = selected.flatMap(i => { const l = licenses.get(i.file.replace(/_/g, " ")); return l ? [{ ...l, label: i.label, entity_id: i.id, role: i.hero ? "hero" as const : "documentary" as const }] : []; });
      const missingImage = selected.find(i => !photos.some(p => p.entity_id === i.id));
      if (missingImage) {
        const {verifiedImageFallback} = await import("./knowledge-agent.server");
        const fallback = await verifiedImageFallback(missingImage.file, missingImage.id, missingImage.label);
        if (fallback) photos.push(fallback);
      }
      for (const a of attractions) a.image = photos.find(p => p.entity_id === a.id)?.url ?? null;
    }
    return { country: code, version: KNOWLEDGE_VERSION, language: "en", translation_status: "original", checked_at: new Date().toISOString(),
      facts: { language_scope_verified: true, capital: ids(country, "P36").map(name).filter(Boolean).join(", ") || null, population: amount(country, "P1082"), area_km2: amount(country, "P2046"), currencies: [...new Set(ids(country, "P38").flatMap(id => related[id] ? values(related[id], "P498").filter((v): v is string => typeof v === "string" && /^[A-Z]{3}$/.test(v)) : []))], languages: statements(country, "P37").filter(c => languageScope(c) === "official").flatMap(c => { const v = c.mainsnak?.datavalue?.value; return v && typeof v === "object" && "id" in v && typeof v.id === "string" && name(v.id) ? [name(v.id) as string] : []; }), regional_languages: statements(country, "P37").filter(c => languageScope(c) === "regional").flatMap(c => { const v = c.mainsnak?.datavalue?.value; return v && typeof v === "object" && "id" in v && typeof v.id === "string" && name(v.id) ? [name(v.id) as string] : []; }), calling_code: str(country, "P474"), driving_side: ids(country, "P1622").map(name).filter(Boolean).join(", ") || null, wikidata: item },
      sections, heritage: canonicalEntities(heritage), attractions: canonicalEntities(attractions), cities: canonicalEntities(cities), festivals: canonicalEntities(festivals), dishes: canonicalEntities(dishes), photos, unavailable };
  });
}
/** Only the requested section is translated; no automatic 249×30 inference sweep. */
export async function localizedGuide(code: string, language: string, section: string, allowAI = true): Promise<CountryGuide> {
  const original = await countryGuide(code); const target = resolveLanguage(language); if (target === "en") return original;
  const fingerprint = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([original.sections[section], original.version]))))].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
  return cached(`guide:language:v6:${code}:${target}:${section}:${fingerprint}:${allowAI ? "translated" : "native"}`, 7 * 86400_000, parseGuide, async () => {
    const copy: CountryGuide = { ...original, language: target, translation_status: "unavailable", sections: { ...original.sections }, unavailable: [...original.unavailable] };
    const lang = wikiLanguage(target), id = original.facts.wikidata;
    if (id) {
      const e = (await entities([id], target))[id];
      const localizedEntities = await entities([...original.attractions, ...original.heritage, ...original.dishes, ...original.festivals].map(r => r.id), target).catch(() => ({} as Record<string, Entity>));
      const localize = <T extends {id: string; name: string}>(rows: T[]) => rows.map(r => ({...r, name: localizedEntities[r.id]?.labels?.[lang]?.value ?? r.name}));
      copy.attractions = localize(original.attractions); copy.heritage = localize(original.heritage); copy.dishes = localize(original.dishes); copy.festivals = localize(original.festivals);
      // Native lead extraction avoids incorrectly matching translated headings to English section names.
      for (const site of ["wiki", "wikivoyage"]) {
        const t = e?.sitelinks?.[`${lang}${site}`]?.title; if (!t) continue;
        const host = `${lang}.${site === "wiki" ? "wikipedia" : site}.org`;
        const text = await extract(host, t).catch(() => ""); const native = splitExtract(text);
        const lead = section === "overview" ? native.get("__lead") : [...native].filter(([heading]) => languageHeading(section, heading)).map(([heading, body]) => `${heading}\n${body}`).join("\n\n");
        if (lead) { copy.sections[section] = [{ heading: t, text: excerpt(lead), source: { name: site === "wiki" ? "Wikipedia" : "Wikivoyage", url: `https://${host}/wiki/${encodeURIComponent(t)}`, license: "CC BY-SA 4.0" } }]; copy.translation_status = "localized"; return copy; }
      }
    }
    const list = original.sections[section] ?? [];
    if (!list.length) return copy;

    try {
      const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
      const key = `knowledge:v6:${code}:${target}:${section}:${fingerprint}:section`;
      const hit = await db.from("content_translation_cache").select("translated_text").eq("cache_key", key).gt("expires_at", new Date().toISOString()).maybeSingle();
      let text = hit.data?.translated_text;
      if (!text) {
        if (!allowAI) throw new Error("No cached translation or native section");
        // One existing-engine call per section, at most one uncached section globally per five minutes.
        // No scheduled AI, automatic retry loop, or new provider/model.
        if (list.length > 6 || JSON.stringify(list).length > 10000) throw new Error("Section exceeds translation work budget");
        const admission = await db.rpc("claim_knowledge_work", {_key:"knowledge:translation:admission", _token:crypto.randomUUID(), _seconds:300});
        if (admission.error || admission.data !== true) throw new Error("Translation usage budget busy");
        const lease = await db.rpc("reserve_content_translation", {_key:key, _target:target, _model:"openai/gpt-6-astra"});
        if (lease.error || lease.data !== true) throw new Error("Translation already reserved");
        const {translateText} = await import("./translation.server");
        text = await translateText(JSON.stringify(list.map(b => ({heading:b.heading,text:b.text}))), target, "en");
        const translated = z.array(z.object({heading:z.string(),text:z.string().min(1)})).parse(JSON.parse(text));
        if (translated.length !== list.length) throw new Error("Translation section mismatch");
        await db.from("content_translation_cache").update({translated_text:JSON.stringify(translated),created_at:new Date().toISOString()}).eq("cache_key",key);
      }
      const translated = z.array(z.object({heading:z.string(),text:z.string().min(1)})).parse(JSON.parse(text));
      if (translated.length !== list.length) throw new Error("Translation section mismatch");
      copy.sections[section] = list.map((b,i) => ({...b,heading:translated[i]?.heading ?? b.heading,text:translated[i]?.text ?? b.text}));
      copy.translation_status = "ai";
    } catch { copy.unavailable.push("Translation unavailable or usage budget reached; original English retained"); }
    return copy;
  });
}
/** Durable, resumable refresh: metadata for every ISO entry, then bounded oldest-first enrichment. */
export async function refreshKnowledge(batch = 1, trigger: "manual" | "scheduled" = "manual") {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const token = crypto.randomUUID();
  const lease = await db.rpc("claim_knowledge_work", {_key: "knowledge:refresh:lease", _token: token, _seconds: 600});
  if (lease.error) throw new Error("Knowledge refresh lease unavailable");
  if (!lease.data) return { skipped: "Refresh already running" };
  try {
  const catalog = await countryCatalog();
  const basicRows = catalog.map(c => ({ cache_key: `knowledge:basic:v4:${c.code}`, payload: { country: c.code, wikidata: c.id, source: `https://www.wikidata.org/wiki/${c.id}`, license: "CC0", checked_at: new Date().toISOString() }, expires_at: new Date(Date.now() + 30 * 86400_000).toISOString() }));
  const write = await db.from("location_lookup_cache").upsert(basicRows); if (write.error) throw new Error("Basic coverage persistence failed");
  const saved = await db.from("location_lookup_cache").select("cache_key,expires_at").like("cache_key", "guide:v6:%:full").limit(300);
  const attempts = await db.from("location_lookup_cache").select("cache_key,expires_at").like("cache_key", "knowledge:refresh:country:%").limit(300);
  const lastAttempt = (code: string) => Date.parse(attempts.data?.find(a => a.cache_key === `knowledge:refresh:country:${code}`)?.expires_at ?? "1970-01-01");
  const missing = catalog.filter(c => !saved.data?.some(s => s.cache_key === `guide:v6:${c.code}:full` && Date.parse(s.expires_at) > Date.now())).sort((a,b) => lastAttempt(a.code) - lastAttempt(b.code));
  const completed: string[] = [], errors: string[] = [];
  for (const c of missing.slice(0, Math.min(3, Math.max(1, batch)))) {
    try { const guide = await countryGuide(c.code); if (guide.version !== KNOWLEDGE_VERSION) throw new Error("Old guide retained after source failure"); completed.push(c.code); errors.push(...guide.unavailable.map(e => `${c.code}: ${e}`)); }
    catch(e) { errors.push(`${c.code}: ${e instanceof Error ? e.message : "unavailable"}`); }
    await db.from("location_lookup_cache").upsert({cache_key: `knowledge:refresh:country:${c.code}`, payload:{country:c.code,trigger,checked_at:new Date().toISOString(),completed:completed.includes(c.code)} as never, expires_at:new Date().toISOString()});
  }
  const result = { trigger, checked_at: new Date().toISOString(), basic: catalog.length, missing_identity: COUNTRY_CODES.filter(c => !catalog.some(r => r.code === c)), completed, errors, remaining: missing.length - completed.length };
  await db.from("location_lookup_cache").upsert({cache_key: "knowledge:refresh:last", payload: result, expires_at: new Date(Date.now()+86400_000).toISOString()});
  if (trigger === "scheduled") await db.from("location_lookup_cache").upsert({cache_key:"knowledge:refresh:scheduled:last",payload:result,expires_at:new Date(Date.now()+86400_000).toISOString()});
  return result;
  } finally { await db.from("location_lookup_cache").delete().eq("cache_key", "knowledge:refresh:lease").contains("payload", {token}); }
}
