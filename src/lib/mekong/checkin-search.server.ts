import { z } from "zod";
import { readBoundedText } from "./safety-refresh.server";
import { osmKind, type CheckinRow } from "./checkin-search";
const cacheRows = z.array(z.object({ name: z.string(), region: z.string(), country: z.string(), latitude: z.number(), longitude: z.number(), kind: z.string() })).max(20);
const raw = z.array(z.object({ lat: z.string(), lon: z.string(), name: z.string().optional(), display_name: z.string(), class: z.string().optional(), category: z.string().optional(), type: z.string().optional(), addresstype: z.string().optional(),
  address: z.record(z.string(), z.string()).optional() })).max(20);
/** Country-restricted Nominatim search (usage policy: shared 1 req/s lease, 7-day cache, identified User-Agent). */
export async function searchCheckin(q: string, country: string | null, language: string, limit = 12): Promise<{ rows: CheckinRow[]; unavailable: boolean }> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const key = `checkin:${country ?? "world"}:${language}:${q.trim().toLowerCase()}`;
  const cached = (await db.from("location_lookup_cache").select("payload").eq("cache_key", key).gt("expires_at", new Date().toISOString()).maybeSingle()).data;
  const hit = cacheRows.safeParse(cached?.payload); if (hit.success) return { rows: hit.data as CheckinRow[], unavailable: false };
  const lease = await db.rpc("claim_location_lookup"); if (lease.error || lease.data !== true) return { rows: [], unavailable: true };
  try {
    const contact = (await db.from("travel_safety_sources").select("contact").eq("adapter", "met").maybeSingle()).data?.contact ?? "";
    const u = new URL("https://nominatim.openstreetmap.org/search");
    u.search = new URLSearchParams({ q, format: "jsonv2", limit: String(limit), addressdetails: "1", "accept-language": language, ...(country ? { countrycodes: country.toLowerCase() } : { featureType: "settlement" }) }).toString();
    const response = await fetch(u, { signal: AbortSignal.timeout(8000), redirect: "manual", headers: { "User-Agent": `MEKONG-WORLD check-in search (${contact})`, Referer: "https://mekong-mosaic-guide.lovable.app", Accept: "application/json" } });
    if (!response.ok) throw new Error("Search unavailable");
    const rows: CheckinRow[] = raw.parse(JSON.parse(await readBoundedText(response, 200000))).map(r => {
      const a = r.address ?? {}, cc = (a["country_code"] ?? "").toUpperCase();
      const name = r.name || r.display_name.split(",")[0]!.trim();
      const region = a["state"] ?? a["province"] ?? a["region"] ?? a["city"] ?? a["county"] ?? "";
      return { name: name.slice(0, 120), region: region.slice(0, 120), country: cc, latitude: Number(r.lat), longitude: Number(r.lon), kind: osmKind(r.class ?? r.category ?? "", r.type ?? "", r.addresstype ?? "") };
    }).filter(r => /^[A-Z]{2}$/.test(r.country));
    await db.from("location_lookup_cache").upsert({ cache_key: key, payload: rows, expires_at: new Date(Date.now() + 7 * 86400000).toISOString() });
    return { rows, unavailable: false };
  } catch { return { rows: [], unavailable: true }; }
}
