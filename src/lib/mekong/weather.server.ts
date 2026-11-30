import { forecastSchema, normalizeForecast, regionalWeatherKey, nextWeatherFetch, forecastView } from "./weather";
import { readBoundedText } from "./safety-refresh.server";
export async function sharedWeather(latitude: number, longitude: number) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const key = regionalWeatherKey(latitude, longitude), [lat, lon] = key.split(":").map(Number);
  if (lat === undefined || lon === undefined) throw new Error("Location unavailable");
  const source = await db.from("travel_safety_sources").select("id,active,contact,terms_accepted_at").eq("adapter", "met").maybeSingle();
  let cache = (await db.from("travel_weather_cache").select("*").eq("cache_key", key).maybeSingle()).data;
  if (!source.data?.active || !source.data.contact || !source.data.terms_accepted_at) return { forecast: null, view: null, checked_at: null, expires_at: null, stale: true, unavailable: true, error: "Weather source not configured", source_url: "https://api.met.no/weatherapi/locationforecast/2.0/" };
  const now = Date.now();
  if (!cache?.expires_at || Date.parse(cache.expires_at) <= now) {
    const lease = await db.rpc("claim_travel_weather", { _key: key, _source: source.data.id });
    if (lease.data === true && !lease.error) {
      try {
        const headers: Record<string, string> = { "User-Agent": `MEKONG-WORLD/12C (${source.data.contact})`, Accept: "application/json" };
        const prior = forecastSchema.safeParse(cache?.payload);
        if (prior.success && prior.data.last_modified) headers["If-Modified-Since"] = prior.data.last_modified;
        const response = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`, { headers, signal: AbortSignal.timeout(12000), redirect: "manual" });
        const expiry = nextWeatherFetch(response.headers.get("Expires"));
        const nowString = new Date().toISOString();
        if (response.status === 304 && cache?.payload) {
          const r = await db.from("travel_weather_cache").update({ checked_at: nowString, expires_at: expiry, next_attempt_at: expiry, lease_until: null, error: null }).eq("cache_key", key).select("*").single();
          if (r.error) throw new Error("Weather cache unavailable"); cache = r.data;
        } else {
          if (!response.ok) throw new Error(`Weather service unavailable (HTTP ${response.status})`);
          const normalized = normalizeForecast(JSON.parse(await readBoundedText(response, 1000000)), lat, lon), modified = response.headers.get("Last-Modified");
          const parsed = { ...normalized, ...(modified ? { last_modified: modified } : {}) };
          const r = await db.from("travel_weather_cache").update({ payload: parsed, source_time: parsed.source_time, checked_at: nowString, expires_at: expiry, next_attempt_at: expiry, lease_until: null, error: response.status === 203 ? "Provider version deprecated" : null }).eq("cache_key", key).select("*").single();
          if (r.error) throw new Error("Weather cache unavailable"); cache = r.data;
        }
        await db.from("travel_safety_sources").update({ last_success_at: nowString, next_check_at: expiry, status: "available", last_error: null }).eq("id", source.data.id);
      } catch (e) {
        const error = e instanceof Error && e.message.startsWith("Weather service") ? e.message : "Weather service or response unavailable";
        await db.from("travel_weather_cache").update({ next_attempt_at: new Date(Date.now() + 3600000).toISOString(), lease_until: null, error }).eq("cache_key", key);
        await db.from("travel_safety_sources").update({ status: "unavailable", last_error: error }).eq("id", source.data.id);
        cache = (await db.from("travel_weather_cache").select("*").eq("cache_key", key).maybeSingle()).data;
      }
    }
  }
  const parsed = forecastSchema.safeParse(cache?.payload);
  const stale = !cache?.expires_at || Date.parse(cache.expires_at) <= Date.now() || !cache.source_time || Date.parse(cache.source_time) < Date.now() - 12 * 3600000;
  const forecast = parsed.success ? parsed.data : null;
  return { forecast, view: forecast ? forecastView(forecast, lat, lon) : null, checked_at: cache?.checked_at ?? null, expires_at: cache?.expires_at ?? null, stale, unavailable: !forecast, error: cache?.error ?? null, source_url: "https://api.met.no/weatherapi/locationforecast/2.0/" };
}