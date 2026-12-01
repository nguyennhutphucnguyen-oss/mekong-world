import { z } from "zod";
import { eligibleKnowledgeImage } from "./knowledge-quality";
import type { CountryGuide } from "./knowledge";

const imageResult = z.object({ id: z.string(), title: z.string(), url: z.string().url(), foreign_landing_url: z.string().url(), creator: z.string().nullable(), license: z.string(), license_version: z.string(), license_url: z.string().url(), source: z.string(), category: z.string().nullable(), width: z.number().nullable(), height: z.number().nullable() });
const responseSchema = z.object({ results: imageResult.array() });
const UA = "MEKONG-WORLD/1.0 (nguyennhutphucnguyen@gmail.com)";

const familyOf = (host: string) => host.endsWith("wikipedia.org") ? "wikipedia" : host.endsWith("wikivoyage.org") ? "wikivoyage" : host;
const backoffMemo = new Map<string, number>();
/** Durable provider backoff shared by every worker: honours Retry-After, otherwise doubles up to one hour. */
export async function recordProviderBackoff(host: string, retryAfter: string | null) {
  const {supabaseAdmin: db} = await import("@/integrations/supabase/client.server");
  const family = familyOf(host), key = `knowledge:backoff:${family}`;
  const prev = await db.from("location_lookup_cache").select("payload").eq("cache_key", key).maybeSingle();
  const lastSeconds = Number((prev.data?.payload as {seconds?: number} | null)?.seconds ?? 30);
  const stated = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : null;
  const seconds = Math.min(3600, Math.max(30, stated ?? lastSeconds * 2));
  const until = Date.now() + seconds * 1000; backoffMemo.set(family, until);
  await db.from("location_lookup_cache").upsert({cache_key: key, payload: {seconds, until: new Date(until).toISOString()} as never, expires_at: new Date(until).toISOString()});
}
export async function providerBackoffUntil(host: string) {
  const family = familyOf(host), memo = backoffMemo.get(family) ?? 0;
  if (memo > Date.now()) return memo;
  const {supabaseAdmin: db} = await import("@/integrations/supabase/client.server");
  const row = await db.from("location_lookup_cache").select("expires_at").eq("cache_key", `knowledge:backoff:${family}`).maybeSingle();
  const until = row.data ? Date.parse(row.data.expires_at) : 0; backoffMemo.set(family, until);
  return until > Date.now() ? until : 0;
}
/** Shared Wikimedia family admission; a denied slot never becomes an unbounded retry. */
export async function admitKnowledgeProvider(host: string) {
  if (await providerBackoffUntil(host)) throw new Error(`Knowledge provider backing off: ${familyOf(host)}`);
  const {supabaseAdmin: db} = await import("@/integrations/supabase/client.server");
  const family = familyOf(host);
  const args = {_key:`knowledge:provider:${family}`, _token:crypto.randomUUID(), _seconds:2};
  let lease = await db.rpc("claim_knowledge_work",args);
  if (!lease.error && lease.data !== true) { await new Promise(resolve => setTimeout(resolve,2100)); lease = await db.rpc("claim_knowledge_work",args); }
  if (lease.error || lease.data !== true) throw new Error(`Knowledge provider busy: ${family}`);
}

/** Free indexed licensed-image search; results are candidates, never proof of entity identity. */
export async function searchLicensedImages(query: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const cacheKey = `knowledge:openverse:${query.slice(0, 200)}`;
  const hit = await db.from("location_lookup_cache").select("payload,expires_at").eq("cache_key", cacheKey).maybeSingle();
  const previous = responseSchema.safeParse(hit.data?.payload);
  if (previous.success && hit.data && Date.parse(hit.data.expires_at) > Date.now()) return previous.data.results;
  // At most one free search every ten minutes globally (144/day), including failed requests.
  const admission = await db.rpc("claim_knowledge_work", {_key: "knowledge:openverse:admission", _token: crypto.randomUUID(), _seconds: 600});
  if (admission.error || admission.data !== true) return previous.success ? previous.data.results : [];
  try {
    const url = new URL("https://api.openverse.org/v1/images/");
    url.search = new URLSearchParams({q: query.slice(0, 200), page_size: "8", license: "cc0,by,by-sa,pdm", category: "photograph"}).toString();
    const r = await fetch(url, {headers: {"User-Agent": UA}, redirect: "manual", signal: AbortSignal.timeout(10000)});
    if (!r.ok) throw new Error(`Openverse HTTP ${r.status}`);
    const parsed = responseSchema.parse(await r.json());
    const results = parsed.results.filter(i => i.category === "photograph" && i.url.startsWith("https://") && i.foreign_landing_url.startsWith("https://") && eligibleKnowledgeImage({mime: "image/jpeg", width: i.width ?? 0, height: i.height ?? 0, license: i.license === "pdm" ? "Public domain" : i.license === "cc0" ? "CC0" : `CC ${i.license.toUpperCase()} ${i.license_version}`}));
    // Never overwrite a valid earlier search with an empty provider response.
    if (!results.length && previous.success) return previous.data.results;
    await db.from("location_lookup_cache").upsert({cache_key: cacheKey, payload: {results} as never, expires_at: new Date(Date.now() + 7 * 86400_000).toISOString()});
    return results;
  } catch (error) { console.warn("Licensed image search unavailable", error instanceof Error ? error.message : "unknown"); return previous.success ? previous.data.results : []; }
}

/** Only an exact Commons file already declared by Wikidata can be auto-attached.
 * Other indexed social photos stay unverified; a title or search ranking is not identity evidence. */
export async function verifiedImageFallback(file: string, entity: string, label: string): Promise<CountryGuide["photos"][number] | null> {
  const expected = `File:${file.replace(/_/g, " ")}`;
  const candidates = await searchLicensedImages(file.replace(/\.[^.]+$/, "").replace(/_/g, " "));
  const verified = candidates.find(i => {
    const url = new URL(i.foreign_landing_url);
    return url.hostname === "commons.wikimedia.org" && decodeURIComponent(url.pathname.slice(6)).replace(/_/g, " ") === expected;
  });
  if (!verified) return null;
  return {url: verified.url, source: verified.foreign_landing_url, label, entity_id: entity, role: "documentary", author: verified.creator ?? "Openverse source contributor", license: verified.license === "pdm" ? "Public domain" : verified.license === "cc0" ? "CC0" : `CC ${verified.license.toUpperCase()} ${verified.license_version}`, licenseUrl: verified.license_url};
}