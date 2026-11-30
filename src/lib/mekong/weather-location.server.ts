import { z } from "zod";
import { readBoundedText } from "./safety-refresh.server";
import { COUNTRY_CODES } from "./countries";
const rowsSchema = z.array(z.object({ name: z.string().max(500), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), country_code: z.string().optional() })).max(6);
export async function searchWeatherLocation(q: string, language: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const key = `weather-location:${language}:${q.trim().toLowerCase()}`;
  const cached = (await db.from("location_lookup_cache").select("payload").eq("cache_key", key).gt("expires_at", new Date().toISOString()).maybeSingle()).data;
  const parsed = rowsSchema.safeParse(cached?.payload); if (parsed.success) return { rows: parsed.data, unavailable: false };
  const lease = await db.rpc("claim_location_lookup"); if (lease.error || lease.data !== true) return { rows: [], unavailable: true };
  try {
    const source = (await db.from("travel_safety_sources").select("contact").eq("adapter", "met").maybeSingle()).data;
    const u = new URL("https://nominatim.openstreetmap.org/search"); u.search = new URLSearchParams({ q, format: "jsonv2", limit: "6", addressdetails: "1", "accept-language": language }).toString();
    const response = await fetch(u, { signal: AbortSignal.timeout(8000), redirect: "manual", headers: { "User-Agent": `MEKONG-WORLD weather location (${source?.contact ?? ""})`, Accept: "application/json" } });
    if (!response.ok) throw new Error("Search unavailable");
    const raw = z.array(z.object({ display_name: z.string(), lat: z.string(), lon: z.string(), address: z.object({ country_code: z.string().optional() }).optional() })).max(6).parse(JSON.parse(await readBoundedText(response, 100000)));
    const rows = rowsSchema.parse(raw.map(r => { const country = r.address?.country_code?.toUpperCase(); return { name: r.display_name, latitude: Number(r.lat), longitude: Number(r.lon), ...(country && COUNTRY_CODES.includes(country) ? { country_code: country } : {}) }; }));
    await db.from("location_lookup_cache").upsert({ cache_key: key, payload: rows, expires_at: new Date(Date.now() + 7 * 86400000).toISOString() });
    return { rows, unavailable: false };
  } catch { return { rows: [], unavailable: true }; }
}