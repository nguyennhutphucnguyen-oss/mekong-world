import { z } from "zod";
import { COUNTRY_CODES } from "./countries";
import { canonicalEntities, currentStatement, wikiLanguage, SCENERY_TYPES, physicalEntity, languageHeading, photographicFile, KNOWLEDGE_REVISION, revalidateGuide, splitLanguageClaims, selectCover } from "./knowledge-quality";
import { resolveLanguage } from "./languages";
import { licensed } from "./local-landmarks.server";
import { meters, normName } from "./reference-sync.server";
import { countryGuideSchema, countrySummaryText, textBlockSchema, excerpt, referencePlaceSchema, SECTION_SOURCES, COUNTRY_GUIDE_KINDS, compactGuide, splitExtract, type CountryGuide, type ReferencePlace, type TextBlock } from "./knowledge";
const UA = "MEKONG-WORLD/1.0 (nguyennhutphucnguyen@gmail.com)";
const flights = new Map<string, Promise<unknown>>();
const memo = new Map<string, { at: number; value: unknown }>();
async function getJson(url: string) {
  const {admitKnowledgeProvider} = await import("./knowledge-agent.server");
  await admitKnowledgeProvider(new URL(url).hostname);
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/sparql-results+json, application/json" }, signal: AbortSignal.timeout(20000), redirect: "manual" });
  if (r.status === 429) { const {recordProviderBackoff} = await import("./knowledge-agent.server"); await recordProviderBackoff(new URL(url).hostname, r.headers.get("retry-after")); }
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
  catch (e) { if (!(e instanceof Error) || !/5\d\d|timed out|timeout|abort/i.test(e.message + e.name)) throw e; await new Promise(r => setTimeout(r, 1500)); return (await getJson(url)).results?.bindings ?? []; }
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
  const guideKey = /^guide:v\d+:([A-Z]{2}):(full|basic)$/.exec(key);
  if (!prev && guideKey) {
    // Every older revision is a fallback only: parse() revalidates it and it is treated as expired, so it is upgraded.
    const legacyKeys = [6, 5, 4, 3, 2, 1].flatMap(n => [`guide:v${n}:${guideKey[1]}:${guideKey[2]}`, `guide:v${n}:${guideKey[1]}`]);
    const legacy = await supabaseAdmin.from("location_lookup_cache").select("cache_key,payload").in("cache_key", legacyKeys);
    for (const k of legacyKeys) { const r = legacy.data?.find(x => x.cache_key === k); const v = r ? parse(r.payload) : null; if (v) { prev = v; break; } }
  }
  if (prev && row.data && Date.parse(row.data.expires_at) > Date.now()) { memo.set(key, { at: Date.now(), value: prev }); return prev; }
  try {
    const running = flights.get(key);
    if (running) return await running as T;
    const promise = load(); flights.set(key, promise);
    let value: T; try { value = await promise; } finally { flights.delete(key); }
    // A partial outage may add valid records but may never erase last-good content.
    if (prev && partial(value) && guideKey) { const oldGuide = parseGuide(prev), newGuide = parseGuide(value); if (oldGuide && newGuide) value = parseGuide(mergeGuide(oldGuide, newGuide)) as T; }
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
  const lang = wikiLanguage(resolveLanguage(language)); // place names follow the reader's language, English fallback
  const key = `refs:v4:${lat.toFixed(2)}:${lon.toFixed(2)}:${radiusKm}:${lang}`;
  const v = await cached(key, 7 * 86400_000, v => { const r = z.object({ rows: referencePlaceSchema.array(), unavailable: z.array(z.string()) }).safeParse(v); return r.success ? r.data : null; }, async () => {
    const out: ReferencePlace[] = [], unavailable: string[] = [];
    for (const kind of ["attraction", "museum", "nature"] as const) {
      const q = `SELECT ?item ?label ?loc ?dist ?img WHERE { { SELECT ?item ?loc ?dist ?links WHERE { SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${lon} ${lat})"^^geo:wktLiteral . bd:serviceParam wikibase:radius "${radiusKm}" . bd:serviceParam wikibase:distance ?dist . } VALUES ?t { ${KIND_TYPES[kind].map(t => `wd:${t}`).join(" ")} } ?item wdt:P31 ?t ; wikibase:sitelinks ?links . FILTER NOT EXISTS { ?item wdt:P576 [] } FILTER NOT EXISTS { ?item wdt:P5817 wd:Q56556915 } } ORDER BY DESC(?links) ?dist LIMIT 12 } OPTIONAL { ?item wdt:P18 ?img } ${label(lang)} }`;
      out.push(...toRefs(await sparql(q).catch(() => { unavailable.push(kind); return []; }), kind));
    }
    const { osmNearby } = await import("./reference-sync.server");
    const osm = await osmNearby(lat, lon, radiusKm * 1000, lang).catch((e) => { console.error("OpenStreetMap unavailable", e instanceof Error ? e.message : e); unavailable.push("OpenStreetMap"); return []; });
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

export const KNOWLEDGE_VERSION = KNOWLEDGE_REVISION;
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
/** Every read passes the current validation rules, so cached legacy content cannot bypass them. */
const parseGuide = (v: unknown): CountryGuide | null => { const r = countryGuideSchema.safeParse(v); if (!r.success) return null; const { stale: _s, ...g } = revalidateGuide(r.data); return g; };
function mergeGuide(old: CountryGuide, next: CountryGuide): CountryGuide {
  const sections = { ...old.sections, ...Object.fromEntries(Object.entries(next.sections).filter(([, b]) => b.length)) };
  return { ...next, cover: next.cover ?? old.cover, sections, photos: canonicalEntities([...old.photos.map(p => ({...p, id: p.url})), ...next.photos.map(p => ({...p, id: p.url}))]).map(({id: _id, ...p}) => p), heritage: canonicalEntities([...old.heritage, ...next.heritage]), attractions: canonicalEntities([...old.attractions, ...next.attractions]), cities: canonicalEntities([...old.cities, ...next.cities]), festivals: canonicalEntities([...old.festivals, ...next.festivals]), dishes: canonicalEntities([...old.dishes, ...next.dishes]) };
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
function candidateQuery(country: string, compact = false) {
  const groups = [
    ...SCENERY_TYPES.map(type => `?item wdt:P31 wd:${type} ; wdt:P17 wd:${country} ; wdt:P625 [] ; wdt:P18 [] . BIND("nature" AS ?kind)`),
    `?item wdt:P1435 wd:Q9259 ; wdt:P757 [] ; wdt:P17 wd:${country} . BIND("heritage" AS ?kind)`,
    ...(compact ? [] : [["museum","Q33506"],["attraction","Q570116"],["city","Q515"],["festival","Q132241"]].map(([kind,type]) => `?item wdt:P31 wd:${type} ; wdt:P17 wd:${country} . BIND("${kind}" AS ?kind)`)),
    ...(compact ? [] : [`?item wdt:P31 wd:Q746549 ; wdt:P495 wd:${country} . BIND("dish" AS ?kind)`])
  ];
  return `SELECT DISTINCT ?item ?kind WHERE { ${groups.map(g => `{ SELECT DISTINCT ?item ?kind WHERE { ${g} } LIMIT ${g.includes('BIND("nature"') ? 3 : 24} }`).join(" UNION ")} }`;
}
/** Two SPARQL requests on a cold catalog, one on a warm catalog; bounded entity API batches handle multivalues. */
export async function countryGuide(code: string, basic = false, compact = false, language = "en"): Promise<CountryGuide> {
  const guide = await cached<CountryGuide>(`${compact ? "guide:compact" : "guide"}:${KNOWLEDGE_VERSION}:${code}:${basic ? "basic" : "full"}`, 7 * 86400_000, v => { const g = parseGuide(v); return g && compact ? compactGuide(g) : g; }, async () => {
    if (compact) {
      // Reuse existing source-verified data without regenerating removed content or overwriting full caches.
      const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
      const keys = [KNOWLEDGE_VERSION, "v6", "v5", "v4"].map(v => `guide:${v}:${code}:full`);
      const saved = await db.from("location_lookup_cache").select("cache_key,payload").in("cache_key", keys);
      for (const key of keys) { const g = parseGuide(saved.data?.find(r => r.cache_key === key)?.payload); if (g) return compactGuide(g); }
    }
    const unavailable: string[] = [];
    const identity = (await countryCatalog()).find(c => c.code === code); if (!identity) throw new Error("No country identity available");
    const item = identity.id, country = (await entities([item]))[item]; if (!country) throw new Error("Country entity unavailable");
    const relatedIds = [...ids(country, "P36"), ...ids(country, "P38"), ...ids(country, "P37"), ...ids(country, "P1622"), ...(compact ? [] : ids(country, "P172"))];
    const related = await entities(relatedIds).catch(() => { unavailable.push("Wikidata facts labels"); return {} as Record<string, Entity>; });
    const name = (id: string) => related[id]?.labels?.["en"]?.value ?? null;
    const title = (site: string) => country.sitelinks?.[site]?.title ?? null;
    const wpTitle = title("enwiki"), wvTitle = title("enwikivoyage");
    const texts = basic || compact ? ["", ""] : await Promise.all([wpTitle ? extract("en.wikipedia.org", wpTitle).catch(e => { unavailable.push(`Wikipedia: ${e.message}`); return ""; }) : Promise.resolve(""), wvTitle ? extract("en.wikivoyage.org", wvTitle).catch(e => { unavailable.push(`Wikivoyage: ${e.message}`); return ""; }) : Promise.resolve("")]);
    const wp = splitExtract(texts[0] ?? ""), wv = splitExtract(texts[1] ?? "");
    const sections: Record<string, TextBlock[]> = {};
    const source = (host: string, t: string | null) => ({ name: host.includes("wikivoyage") ? "Wikivoyage" : "Wikipedia", url: `https://${host}/wiki/${encodeURIComponent(t ?? "")}`, license: "CC BY-SA 4.0" });
    for (const [s, src] of Object.entries(SECTION_SOURCES)) sections[s] = [...blocks(wv, src.voyage, source("en.wikivoyage.org", wvTitle)), ...blocks(wp, src.wiki, source("en.wikipedia.org", wpTitle))];
    if (!sections["overview"]?.length) sections["overview"] = blocks(wp, ["__lead"], source("en.wikipedia.org", wpTitle));
    sections["care"] = blocks(wv, ["Entry requirements", "Visas", "Visa", "Get in", "Get around", "Sleep", "Money", "Talk", "Respect", "Customs", "Connect", "Mobile", "Stay safe", "Stay healthy", "Climate"], source("en.wikivoyage.org", wvTitle));
    // Each step is cached on its own, so an interrupted run resumes from the last completed step.
    let candidates: { id: string; kind: string }[] = basic ? [] : await cached(`knowledge:candidates:${KNOWLEDGE_VERSION}:${item}${compact ? ":compact" : ""}`, 7 * 86400_000, v => { const r = z.array(z.object({ id: z.string(), kind: z.string() })).min(1).safeParse(v); return r.success ? r.data : null; }, async () => (await sparql(candidateQuery(item, compact))).map(r => ({ id: qid(String(r.item.value)), kind: String(r.kind.value) }))).catch(e => { unavailable.push(`Wikidata enrichment: ${e.message}`); return []; });
    if (!basic && !candidates.length && unavailable.length) {
      const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
      const prior = await db.from("location_lookup_cache").select("payload").in("cache_key", [6, 5, 4, 3, 2, 1].flatMap(n => [`guide:v${n}:${code}:full`, `guide:v${n}:${code}`])).limit(3);
      for (const r of prior.data ?? []) { const g = parseGuide(r.payload); if (g) candidates.push(...g.attractions.map(a => ({id:a.id,kind:a.kind})), ...g.heritage.map(h => ({id:h.id,kind:"heritage"})), ...g.cities.map(c => ({id:c.id,kind:"city"})), ...g.festivals.map(f => ({id:f.id,kind:"festival"})), ...g.dishes.map(d => ({id:d.id,kind:"dish"}))); }
      candidates = canonicalEntities(candidates);
    }
    if (compact) candidates = candidates.filter(c => COUNTRY_GUIDE_KINDS.some(kind => kind === c.kind));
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
      if (c.kind === "festival") {
        const desc = e.descriptions?.["en"]?.value ?? null, time = (p: string) => { const v = values(e, p)[0]; return v && typeof v === "object" && "time" in v && typeof v.time === "string" ? v.time.replace(/^\+/, "").slice(0, 10) : null; };
        const at = time("P585"), from = time("P580"), to = time("P582");
        // Only a dated single edition is an event date; a festival's historical start year is not.
        const dated = at ?? (from && to && Date.parse(to) - Date.parse(from) < 90 * 86400_000 ? from : null);
        festivals.push({ ...row, description: desc, start: dated, end: at ? at : dated ? to : null, recurring: ids(e, "P837")[0] ?? null, location: ids(e, "P276")[0] ?? null, source_status: desc && /\bcancell?ed\b/i.test(desc) ? "cancelled" : desc && /\bpostponed\b/i.test(desc) ? "postponed" : null });
      }
      if (c.kind === "dish") dishes.push(row);
      for (const file of (c.kind === "nature" && !physicalEntity(ids(e, "P31")) ? [] : values(e, "P18"))) if (typeof file === "string") images.push({ id: c.id, file, label: n, hero: false });
    }
    let photos: CountryGuide["photos"] = [], cover: CountryGuide["cover"] = null;
    if (!basic) {
      const selected = images.filter(r => photographicFile(r.file)).filter((r, i, a) => a.findIndex(x => x.id === r.id && x.file === r.file) === i).slice(0, 48);
      const files = [...new Set(selected.map(i => i.file))].sort();
      const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(files.join("|"))))].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
      const licenseRow = z.array(z.tuple([z.string(), z.object({ url: z.string(), author: z.string(), license: z.string(), licenseUrl: z.string(), source: z.string(), width: z.number(), height: z.number() })]));
      const licenses = new Map(await cached(`knowledge:commons:${KNOWLEDGE_VERSION}:${digest}`, 14 * 86400_000, v => { const r = licenseRow.safeParse(v); return r.success ? r.data : null; }, async () => [...(await licensed(files, "documentary")).entries()]).catch(e => { unavailable.push(`Wikimedia Commons: ${e.message}`); return []; }));
      photos = selected.flatMap(i => { const l = licenses.get(i.file.replace(/_/g, " ")); return l ? [{ ...l, label: i.label, entity_id: i.id, role: i.hero ? "hero" as const : "documentary" as const }] : []; });
      const missingImage = selected.find(i => !photos.some(p => p.entity_id === i.id));
      if (missingImage) {
        const {verifiedImageFallback} = await import("./knowledge-agent.server");
        const fallback = await verifiedImageFallback(missingImage.file, missingImage.id, missingImage.label);
        if (fallback) photos.push(fallback);
      }
      for (const a of attractions) a.image = photos.find(p => p.entity_id === a.id)?.url ?? null;
      const weight = (id: string) => Object.keys(details[id]?.sitelinks ?? {}).length;
      const chosen = selectCover(photos, [...heritage, ...attractions].map(l => ({ id: l.id, weight: weight(l.id) })), item);
      cover = chosen ? { ...chosen, role: "cover" } : null;
    }
    // Event dates and places are Wikidata items; resolve their labels in one cached batch.
    const eventIds = festivals.flatMap(f => [f.recurring, f.location]).filter((v): v is string => !!v);
    const eventLabels = eventIds.length ? await entities(eventIds).catch(() => ({} as Record<string, Entity>)) : {};
    for (const f of festivals) { f.recurring = f.recurring ? eventLabels[f.recurring]?.labels?.["en"]?.value ?? null : null; f.location = f.location ? eventLabels[f.location]?.labels?.["en"]?.value ?? null : null; }
    return { country: code, summary: null, version: KNOWLEDGE_VERSION, language: "en", translation_status: "original", checked_at: new Date().toISOString(),
      facts: { language_scope_verified: true, capital: ids(country, "P36").map(name).filter(Boolean).join(", ") || null, population: amount(country, "P1082"), area_km2: amount(country, "P2046"), currencies: [...new Set(ids(country, "P38").flatMap(id => related[id] ? values(related[id], "P498").filter((v): v is string => typeof v === "string" && /^[A-Z]{3}$/.test(v)) : []))], languages: splitLanguageClaims(statements(country, "P37")).official.flatMap(c => { const v = c.mainsnak?.datavalue?.value; return v && typeof v === "object" && "id" in v && typeof v.id === "string" && name(v.id) ? [name(v.id) as string] : []; }), regional_languages: splitLanguageClaims(statements(country, "P37")).regional.flatMap(c => { const v = c.mainsnak?.datavalue?.value; return v && typeof v === "object" && "id" in v && typeof v.id === "string" && name(v.id) ? [name(v.id) as string] : []; }), ethnic_groups: ids(country, "P172").map(name).filter((n): n is string => !!n), calling_code: str(country, "P474"), driving_side: ids(country, "P1622").map(name).filter(Boolean).join(", ") || null, wikidata: item },
      sections, heritage: canonicalEntities(heritage), attractions: canonicalEntities(attractions), cities: canonicalEntities(cities), festivals: canonicalEntities(festivals), dishes: canonicalEntities(dishes), photos, cover, unavailable };
  });
  return basic || compact ? { ...guide, summary: await countrySummary(guide.facts.wikidata, language) } : guide;
}

/** Independent native-source cache also enriches legacy compact/basic records without rewriting them. */
async function countrySummary(id: string | null, language: string): Promise<string | null> {
  if (!id) return null;
  const lang = wikiLanguage(resolveLanguage(language));
  try {
    const entity = (await entities([id], language))[id];
    for (const sourceLanguage of [...new Set([lang, "en"])]) {
      const title = entity?.sitelinks?.[`${sourceLanguage}wiki`]?.title;
      if (!title) continue;
      const summary = await cached(`knowledge:summary:v2:${sourceLanguage}:${id}:${title}`, 30 * 86400_000,
        v => typeof v === "string" && v.trim() ? v : null,
        async () => {
          const data = await getJson(`https://${sourceLanguage}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=extracts&exintro=1&explaintext=1&exsentences=2&redirects=1&titles=${encodeURIComponent(title)}`);
          const text = countrySummaryText(String(data.query?.pages?.[0]?.extract ?? ""), sourceLanguage);
          if (!text) throw new Error("No short Wikipedia introduction");
          return text;
        }).catch(() => null);
      if (summary) return summary;
    }
  } catch { /* Intro failures never prevent an existing guide from rendering. */ }
  return null;
}
const sha = async (text: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, "0")).join("");
/** Daily ceiling on uncached AI section translations across all visitors (each ≈0.1–0.4 credits). */
export const GUIDE_TRANSLATIONS_PER_DAY = 100;
const overlaySchema = z.object({ translation_status: z.enum(["localized", "ai", "unavailable"]), heading_source: z.string().nullable(), blocks: z.array(textBlockSchema) });
type Overlay = z.infer<typeof overlaySchema>;
/** A section overlay depends on exactly the section text and revision it was made from; facts, images and names always come from the current base guide. */
async function sectionOverlay(original: CountryGuide, code: string, target: string, section: string, allowAI: boolean): Promise<Overlay> {
  const list = original.sections[section] ?? [];
  const fingerprint = (await sha(JSON.stringify([KNOWLEDGE_VERSION, section, list.map(b => [b.heading, b.text, b.source.url])]))).slice(0, 24);
  return cached<Overlay>(`guide:overlay:${KNOWLEDGE_VERSION}:${code}:${target}:${section}:${fingerprint}`, 30 * 86400_000, v => { const r = overlaySchema.safeParse(v); return r.success ? r.data : null; }, async () => {
    const lang = wikiLanguage(target), id = original.facts.wikidata;
    if (id && section !== "care") {
      const e = (await entities([id], target).catch(() => ({} as Record<string, Entity>)))[id];
      // Native articles first: authored text in the reader's language costs nothing.
      for (const site of ["wiki", "wikivoyage"]) {
        const t = e?.sitelinks?.[`${lang}${site}`]?.title; if (!t) continue;
        const host = `${lang}.${site === "wiki" ? "wikipedia" : site}.org`;
        const native = splitExtract(await extract(host, t).catch(() => ""));
        const lead = section === "overview" ? native.get("__lead") : [...native].filter(([heading]) => languageHeading(section, heading)).map(([heading, body]) => `${heading}\n${body}`).join("\n\n");
        if (lead) return { translation_status: "localized" as const, heading_source: t, blocks: [{ heading: t, text: excerpt(lead), source: { name: site === "wiki" ? "Wikipedia" : "Wikivoyage", url: `https://${host}/wiki/${encodeURIComponent(t)}`, license: "CC BY-SA 4.0" } }] };
      }
    }
    const unavailable = { translation_status: "unavailable" as const, heading_source: null, blocks: [] };
    if (!list.length || !allowAI) return unavailable;
    try {
      const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
      // The shared translation cache only accepts SHA-256 keys.
      const key = await sha(`knowledge:${KNOWLEDGE_VERSION}:${code}:${target}:${section}:${fingerprint}`);
      const hit = await db.from("content_translation_cache").select("translated_text").eq("cache_key", key).gt("expires_at", new Date().toISOString()).maybeSingle();
      let text = hit.data?.translated_text ?? null;
      if (!text) {
        // Long sections are split into at most three ≤9,000-character requests, each counted against the daily ceiling.
        const work = list.slice(0, 8).map(b => ({ heading: b.heading, text: b.text })), chunks: typeof work[] = [];
        for (const b of work) { const last = chunks[chunks.length - 1]; if (last && JSON.stringify([...last, b]).length <= 9000) last.push(b); else chunks.push([b]); }
        if (chunks.length > 3) chunks.length = 3;
        const day = new Date().toISOString().slice(0, 10);
        const used = await db.from("location_lookup_cache").select("cache_key", { count: "exact", head: true }).like("cache_key", `knowledge:translation:receipt:${day}:%`);
        if (used.error || (used.count ?? 0) + chunks.length > GUIDE_TRANSLATIONS_PER_DAY) return unavailable;
        // One uncached section every 15 s globally; others retry shortly from the client.
        const admission = await db.rpc("claim_knowledge_work", { _key: "knowledge:translation:admission", _token: crypto.randomUUID(), _seconds: 15 });
        if (admission.error || admission.data !== true) return unavailable;
        const lease = await db.rpc("reserve_content_translation", { _key: key, _target: target, _model: "openai/gpt-6-astra" });
        if (lease.error || lease.data !== true) return unavailable;
        const { translateText } = await import("./translation.server");
        const parsed: { heading: string; text: string }[] = [];
        for (const [n, chunk] of chunks.entries()) {
          await db.from("location_lookup_cache").upsert({ cache_key: `knowledge:translation:receipt:${day}:${key.slice(0, 24)}:${n}`, payload: { country: code, target, section } as never, expires_at: new Date(Date.now() + 2 * 86400_000).toISOString() });
          const out = await translateText(JSON.stringify(chunk), resolveLanguage(target), "en");
          parsed.push(...z.array(z.object({ heading: z.string(), text: z.string().min(1) })).length(chunk.length).parse(JSON.parse(out)));
        }
        text = JSON.stringify(parsed);
        await db.from("content_translation_cache").update({ translated_text: text, created_at: new Date().toISOString() }).eq("cache_key", key);
      }
      const translated = z.array(z.object({ heading: z.string(), text: z.string().min(1) })).parse(JSON.parse(text));
      // Untranslated remainder (beyond the bounded work) stays in the original language rather than being dropped.
      return { translation_status: "ai" as const, heading_source: null, blocks: list.map((b, n) => translated[n] ? { ...b, heading: translated[n].heading, text: translated[n].text, original_heading: b.heading } : b) };
    } catch (e) { console.warn("guide translation unavailable", e instanceof Error ? e.message : "unknown"); return unavailable; }
  });
}
/** Base guide plus the selected section in the reader's language, for guests and members alike. */
export async function localizedGuide(code: string, language: string, section: string, allowAI = true, compact = false): Promise<CountryGuide> {
  const original = await countryGuide(code, false, compact, language); const target = resolveLanguage(language); if (target === "en" || (compact && section === "community")) return original;
  const lang = wikiLanguage(target);
  const [overlay, labels] = await Promise.all([
    compact ? Promise.resolve({ translation_status: "localized" as const, heading_source: null, blocks: [] }) : sectionOverlay(original, code, target, section, allowAI),
    entities([...original.attractions, ...original.heritage, ...original.dishes, ...original.festivals].map(r => r.id), target).catch(() => ({} as Record<string, Entity>)),
  ]);
  const localize = <T extends { id: string; name: string }>(rows: T[]) => rows.map(r => ({ ...r, name: labels[r.id]?.labels?.[lang]?.value ?? r.name }));
  return { ...original, language: target, translation_status: overlay.translation_status, sections: overlay.blocks.length ? { ...original.sections, [section]: overlay.blocks } : original.sections,
    attractions: localize(original.attractions), heritage: localize(original.heritage), dishes: localize(original.dishes), festivals: localize(original.festivals),
    unavailable: overlay.translation_status === "unavailable" ? [...original.unavailable, "Translation pending; original English shown"] : original.unavailable };
}

type GuideState = "current" | "stale" | "missing";
/** Revision-aware state of every ISO entry from stored rows only (no provider calls). */
export async function knowledgeCoverage() {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const rows: { cache_key: string; expires_at: string; version: string | null }[] = [];
  for (let from = 0; ; from += 1000) {
    const page = await db.from("location_lookup_cache").select("cache_key,expires_at,payload->>version").like("cache_key", "guide:v%").not("cache_key", "like", "guide:%:basic").range(from, from + 999);
    if (page.error) throw new Error("Coverage unavailable");
    rows.push(...(page.data ?? []).map(r => ({ cache_key: r.cache_key, expires_at: r.expires_at, version: (r as { version?: string | null }).version ?? null })));
    if ((page.data?.length ?? 0) < 1000) break;
  }
  const state = new Map<string, GuideState>(COUNTRY_CODES.map(c => [c, "missing"]));
  for (const r of rows) {
    const code = /^guide:v\d+:([A-Z]{2})(?::full)?$/.exec(r.cache_key)?.[1]; if (!code || !state.has(code)) continue;
    const fresh = r.cache_key === `guide:${KNOWLEDGE_VERSION}:${code}:full` && r.version === KNOWLEDGE_VERSION && Date.parse(r.expires_at) > Date.now();
    if (fresh) state.set(code, "current"); else if (state.get(code) === "missing") state.set(code, "stale");
  }
  return state;
}
const refreshAttempt = z.object({ failures: z.number().default(0), next_at: z.string().default("1970-01-01T00:00:00Z") });
/** Bounded, resumable synchronization: missing, then legacy/expired guides; per-country exponential retry; provider backoff; durable receipts. */
export async function refreshKnowledge(batch = 1, trigger: "manual" | "scheduled" = "manual") {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const started = new Date().toISOString(), runKey = `knowledge:refresh:run:${started}`;
  const receipt = (payload: Record<string, unknown>) => db.from("location_lookup_cache").upsert({ cache_key: runKey, payload: { trigger, started, ...payload } as never, expires_at: new Date(Date.now() + 30 * 86400_000).toISOString() });
  const token = crypto.randomUUID();
  const lease = await db.rpc("claim_knowledge_work", { _key: "knowledge:refresh:lease", _token: token, _seconds: 300 });
  if (lease.error) throw new Error("Knowledge refresh lease unavailable");
  if (!lease.data) { await receipt({ state: "skipped", reason: "already running" }); return { skipped: "Refresh already running" }; }
  await receipt({ state: "started" });
  try {
    const { providerBackoffUntil } = await import("./knowledge-agent.server");
    const backoff = Math.max(await providerBackoffUntil("query.wikidata.org"), await providerBackoffUntil("www.wikidata.org"), await providerBackoffUntil("commons.wikimedia.org"));
    if (backoff) { const r = { state: "backing_off", until: new Date(backoff).toISOString() }; await receipt(r); return r; }
    const catalog = await countryCatalog();
    const basicCount = await db.from("location_lookup_cache").select("cache_key", { count: "exact", head: true }).like("cache_key", "knowledge:basic:v4:%").gt("expires_at", new Date(Date.now() + 86400_000).toISOString());
    if ((basicCount.count ?? 0) < catalog.length) await db.from("location_lookup_cache").upsert(catalog.map(c => ({ cache_key: `knowledge:basic:v4:${c.code}`, payload: { country: c.code, wikidata: c.id, source: `https://www.wikidata.org/wiki/${c.id}`, license: "CC0", checked_at: started }, expires_at: new Date(Date.now() + 30 * 86400_000).toISOString() })));
    const coverage = await knowledgeCoverage();
    const attempts = await db.from("location_lookup_cache").select("cache_key,payload").like("cache_key", "knowledge:refresh:country:%").limit(400);
    const attempt = (code: string) => { const r = refreshAttempt.safeParse(attempts.data?.find(a => a.cache_key === `knowledge:refresh:country:${code}`)?.payload ?? {}); return r.success ? r.data : { failures: 0, next_at: "1970-01-01T00:00:00Z" }; };
    const rank: Record<GuideState, number> = { missing: 0, stale: 1, current: 2 };
    const queue = catalog.filter(c => coverage.get(c.code) !== "current" && Date.parse(attempt(c.code).next_at) <= Date.now())
      .sort((a, b) => rank[coverage.get(a.code)!] - rank[coverage.get(b.code)!] || Date.parse(attempt(a.code).next_at) - Date.parse(attempt(b.code).next_at));
    const completed: string[] = [], errors: string[] = [], deadline = Date.now() + 240_000;
    for (const c of queue.slice(0, Math.min(5, Math.max(1, batch)))) {
      if (Date.now() > deadline) break;
      let ok = false;
      try { const guide = await countryGuide(c.code); ok = guide.version === KNOWLEDGE_VERSION && !guide.unavailable.length; errors.push(...guide.unavailable.map(e => `${c.code}: ${e}`)); if (guide.version === KNOWLEDGE_VERSION) completed.push(c.code); }
      catch (e) { errors.push(`${c.code}: ${e instanceof Error ? e.message : "unavailable"}`); }
      const failures = ok ? 0 : attempt(c.code).failures + 1;
      await db.from("location_lookup_cache").upsert({ cache_key: `knowledge:refresh:country:${c.code}`, payload: { country: c.code, trigger, checked_at: new Date().toISOString(), completed: ok, failures, next_at: new Date(Date.now() + (ok ? 0 : Math.min(6 * 3600_000, 600_000 * 2 ** (failures - 1)))).toISOString() } as never, expires_at: new Date(Date.now() + 30 * 86400_000).toISOString() });
    }
    const after = await knowledgeCoverage(), count = (s: GuideState) => [...after.values()].filter(v => v === s).length;
    const result = { state: "finished", trigger, checked_at: new Date().toISOString(), basic: catalog.length, missing_identity: COUNTRY_CODES.filter(c => !catalog.some(r => r.code === c)), completed, errors: errors.slice(0, 20), coverage: { current: count("current"), stale: count("stale"), missing: count("missing"), total: COUNTRY_CODES.length }, remaining: count("stale") + count("missing") };
    await receipt(result);
    await db.from("location_lookup_cache").upsert({ cache_key: "knowledge:refresh:last", payload: result, expires_at: new Date(Date.now() + 86400_000).toISOString() });
    if (trigger === "scheduled") await db.from("location_lookup_cache").upsert({ cache_key: "knowledge:refresh:scheduled:last", payload: result, expires_at: new Date(Date.now() + 7 * 86400_000).toISOString() });
    return result;
  } catch (e) { await receipt({ state: "failed", error: e instanceof Error ? e.message : "unknown" }); throw e; }
  finally { await db.from("location_lookup_cache").delete().eq("cache_key", "knowledge:refresh:lease").contains("payload", { token }); }
}
