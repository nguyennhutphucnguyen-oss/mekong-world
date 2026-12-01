import { COUNTRY_LANDMARKS } from "./country-landmarks";
import { LANGUAGE_CODES } from "./languages";
import { wikiLanguage } from "./knowledge-quality";
import { licensed } from "./local-landmarks.server";
import type { CountryGuide } from "./knowledge";
type Photo = CountryGuide["photos"][number];

const UA = "MEKONG-WORLD/1.0 (nguyennhutphucnguyen@gmail.com)";
const TTL = 30 * 86400_000, MISS_TTL = 86400_000;
const KEY = (code: string) => `knowledge:landmark:v2:${code}`;
/** Cached per country: the landmark's Wikidata labels and licensed Commons photo, or null when unresolved. */
type Entry = { qid: string; title: string; labels: Record<string, string>; photo: Omit<Photo, "label"> } | null;
const memo = new Map<string, { at: number; value: Entry }>();
const norm = (t: string) => t.replace(/_/g, " ").trim().toLowerCase();

async function getJson(url: string) {
  const { admitKnowledgeProvider } = await import("./knowledge-agent.server");
  await admitKnowledgeProvider(new URL(url).hostname);
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(15000), redirect: "manual" });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${new URL(url).hostname}`);
  return r.json() as Promise<any>;
}

/** Title -> Wikidata item (enwiki sitelink) -> P18 -> licensed Commons image; 50 titles per request. */
async function resolveBatch(codes: string[]): Promise<Map<string, Entry>> {
  const out = new Map<string, Entry>();
  const titles = codes.map(c => COUNTRY_LANDMARKS[c] ?? "").filter(Boolean);
  // Wikipedia resolves normalisation and redirects (e.g. "Ha Long Bay" -> "Hạ Long Bay") to the Wikidata item.
  const w = await getJson(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(titles.join("|"))}`);
  const alias = new Map<string, string>(); for (const x of [...(w.query?.normalized ?? []), ...(w.query?.redirects ?? [])]) alias.set(norm(x.to), alias.get(norm(x.from)) ?? norm(x.from));
  const qidCode = new Map<string, string>();
  for (const pg of w.query?.pages ?? []) { const q = pg?.pageprops?.wikibase_item; const original = alias.get(norm(String(pg.title))) ?? norm(String(pg.title)); const code = codes.find(c => norm(COUNTRY_LANDMARKS[c] ?? "") === original); if (q && code) qidCode.set(q, code); }
  if (!qidCode.size) { for (const c of codes) out.set(c, null); return out; }
  const langs = [...new Set(LANGUAGE_CODES.map(l => wikiLanguage(l)))].join("|");
  const d = await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels&languages=${encodeURIComponent(langs)}&ids=${[...qidCode.keys()].join("|")}`);
  const found: { code: string; qid: string; title: string; file: string; labels: Record<string, string> }[] = [];
  for (const e of Object.values<any>(d.entities ?? {})) {
    const code = qidCode.get(String(e?.id)); const title = code ? COUNTRY_LANDMARKS[code] ?? "" : "";
    const file = e?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    if (!code || typeof file !== "string") continue;
    const labels: Record<string, string> = {}; for (const [k, v] of Object.entries<any>(e.labels ?? {})) if (typeof v?.value === "string") labels[k] = v.value;
    found.push({ code, qid: String(e.id), title, file, labels });
  }
  const lic = found.length ? await licensed(found.map(f => f.file), "hero") : new Map();
  // Portrait landmark photos (e.g. towers) are still genuine covers; displayed with object-fit cover.
  const rest = found.filter(f => !lic.has(f.file.replace(/_/g, " ")));
  const doc = rest.length ? await licensed(rest.map(f => f.file), "documentary") : new Map();
  for (const f of found) { const l = lic.get(f.file.replace(/_/g, " ")) ?? doc.get(f.file.replace(/_/g, " ")); if (l) out.set(f.code, { qid: f.qid, title: f.title, labels: f.labels, photo: { url: l.url, author: l.author, license: l.license, licenseUrl: l.licenseUrl, source: l.source, entity_id: f.qid, role: "cover", width: l.width, height: l.height } }); }
  for (const c of codes) if (!out.has(c)) out.set(c, null);
  return out;
}

/** Landmark cover per country; null means "use the existing cover selection". Never throws. */
export async function countryLandmarkCovers(codes: string[], language: string): Promise<Record<string, Photo | null>> {
  const wanted = [...new Set(codes)].filter(c => COUNTRY_LANDMARKS[c]);
  const entries = new Map<string, Entry>();
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const fresh = wanted.filter(c => { const m = memo.get(c); if (m && Date.now() - m.at < 3600_000) { entries.set(c, m.value); return false; } return true; });
    const rows = fresh.length ? (await supabaseAdmin.from("location_lookup_cache").select("cache_key,payload,expires_at").in("cache_key", fresh.map(KEY))).data ?? [] : [];
    const missing: string[] = [];
    for (const c of fresh) {
      const r = rows.find(x => x.cache_key === KEY(c));
      if (r && Date.parse(r.expires_at) > Date.now()) { const v = (r.payload as { entry?: Entry })?.entry ?? null; entries.set(c, v); memo.set(c, { at: Date.now(), value: v }); }
      else missing.push(c);
    }
    for (let i = 0; i < missing.length; i += 50) {
      const batch = missing.slice(i, i + 50);
      const resolved = await resolveBatch(batch).catch(e => { console.error("landmark covers unavailable", e instanceof Error ? e.message : e); return null; });
      if (!resolved) break; // provider failure: fall back this time, retry on a later request
      await supabaseAdmin.from("location_lookup_cache").upsert(batch.map(c => ({ cache_key: KEY(c), payload: { entry: resolved.get(c) ?? null } as never, expires_at: new Date(Date.now() + (resolved.get(c) ? TTL : MISS_TTL)).toISOString() })));
      for (const c of batch) { const v = resolved.get(c) ?? null; entries.set(c, v); memo.set(c, { at: Date.now(), value: v }); }
    }
  } catch (e) { console.error("landmark cache unavailable", e instanceof Error ? e.message : e); }
  const lang = wikiLanguage(language as never);
  const result: Record<string, Photo | null> = {};
  for (const c of codes) { const e = entries.get(c); result[c] = e ? { ...e.photo, label: e.labels[lang] ?? e.labels["en"] ?? e.title } : null; }
  return result;
}
