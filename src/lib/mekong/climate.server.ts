import { climateSchema, normalizeClimate } from "./climate";
import { readBoundedText } from "./safety-refresh.server";
export async function sharedClimate(latitude: number, longitude: number) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const lat = Math.round(latitude * 2) / 2, lon = Math.round(longitude / .625) * .625, key = `climate:${lat}:${lon}`;
  const source = (await db.from("travel_safety_sources").select("id,active").eq("host", "power.larc.nasa.gov").maybeSingle()).data;
  let cache = (await db.from("travel_weather_cache").select("*").eq("cache_key", key).maybeSingle()).data;
  if (!source?.active) return { climate: null, checked_at: null, stale: true, error: "Seasonal source unavailable" };
  if (!cache?.expires_at || Date.parse(cache.expires_at) <= Date.now()) {
    const lease = await db.rpc("claim_travel_climate", { _key: key, _source: source.id });
    if (lease.data === true && !lease.error) try {
      const response = await fetch(`https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=T2M,PRECTOTCORR&community=RE&longitude=${lon}&latitude=${lat}&format=JSON`, { signal: AbortSignal.timeout(12000), redirect: "manual" });
      if (!response.ok) throw new Error("Seasonal service unavailable");
      const payload = normalizeClimate(JSON.parse(await readBoundedText(response, 1000000))), checked = new Date().toISOString(), expires = new Date(Date.now() + 30 * 86400000).toISOString();
      const r = await db.from("travel_weather_cache").update({ payload, checked_at: checked, expires_at: expires, next_attempt_at: expires, lease_until: null, error: null }).eq("cache_key", key).select("*").single();
      if (r.error) throw new Error("Seasonal cache unavailable"); cache = r.data;
      await db.from("travel_safety_sources").update({ last_success_at: checked, next_check_at: expires, status: "available", last_error: null }).eq("id", source.id);
    } catch {
      await db.from("travel_weather_cache").update({ next_attempt_at: new Date(Date.now() + 3600000).toISOString(), lease_until: null, error: "Seasonal service or validated data unavailable" }).eq("cache_key", key);
      await db.from("travel_safety_sources").update({ status: "unavailable", last_error: "Seasonal service or validated data unavailable" }).eq("id", source.id);
      cache = (await db.from("travel_weather_cache").select("*").eq("cache_key", key).maybeSingle()).data;
    }
  }
  const p = climateSchema.safeParse(cache?.payload);
  return { climate: p.success ? p.data : null, checked_at: cache?.checked_at ?? null, stale: !cache?.expires_at || Date.parse(cache.expires_at) <= Date.now(), error: cache?.error ?? (p.success ? null : "Seasonal service unavailable") };
}