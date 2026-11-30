import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { weatherRequestSchema, coordinatesSchema } from "./weather";
import { safetyAlertSchema, sourceEditSchema, alertEditSchema, relevantAlerts, type SafetyPoint } from "./safety";

export const getWeather = createServerFn({ method: "GET" }).inputValidator(i => weatherRequestSchema.parse(i)).handler(async ({ data }) => { const { sharedWeather } = await import("./weather.server"); return sharedWeather(data.latitude, data.longitude); });
export const getSeasonalClimate = createServerFn({ method: "GET" }).inputValidator(i => weatherRequestSchema.parse(i)).handler(async ({ data }) => { const { sharedClimate } = await import("./climate.server"); return sharedClimate(data.latitude, data.longitude); });
export const findWeatherLocation = createServerFn({ method: "GET" }).inputValidator(i => z.object({ q: z.string().trim().min(3).max(120), language: z.enum(["en", "vi"]) }).parse(i)).handler(async ({ data }) => { const { searchWeatherLocation } = await import("./weather-location.server"); return searchWeatherLocation(data.q, data.language); });
export const getPublicSafety = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return { rows: [], sources: [], unavailable: true, limited: false };
  const { publicDatabase } = await import("./public-db.server"); const db = publicDatabase(url, key);
  const [alerts, sources] = await Promise.all([db.from("travel_safety_alerts").select("*").eq("active", true).gt("expires_at", new Date().toISOString()).order("source_time", { ascending: false }).order("id").limit(1000), db.rpc("public_travel_safety_status")]);
  const rows = alerts.data?.flatMap(a => { const p = safetyAlertSchema.safeParse(a); return p.success ? [p.data] : []; }) ?? [];
  return { rows, sources: sources.data ?? [], unavailable: !!alerts.error || !!sources.error, limited: alerts.data?.length === 1000 };
});
export const getMySafety = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const [preferences, trips, alerts, history] = await Promise.all([
    context.supabase.from("travel_safety_preferences").select("*").eq("user_id", context.userId).maybeSingle(),
    context.supabase.from("journeys").select("id,title,start_date,end_date,stops").eq("user_id", context.userId).gte("end_date", new Date().toISOString().slice(0, 10)).order("start_date").order("id").limit(100),
    context.supabase.from("travel_safety_alerts").select("*").eq("active", true).gt("expires_at", new Date().toISOString()).order("source_time", { ascending: false }).order("id").limit(1000),
    context.supabase.from("travel_notification_history").select("id,notification_day,status,created_at").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(30),
  ]);
  if (preferences.error || trips.error || alerts.error || history.error) throw new Error("Private safety information unavailable");
  const pref = preferences.data, ids = new Set<string>();
  const stopsSchema = z.array(z.object({ place_id: z.uuid(), date: z.iso.date() })).max(50);
  const stops = pref?.include_trips === false ? [] : trips.data.flatMap(t => { const p = stopsSchema.safeParse(t.stops); return p.success ? p.data : []; });
  stops.forEach(s => ids.add(s.place_id));
  // Bound related reads, batching destination IDs rather than querying once per stop.
  const places = ids.size ? await context.supabase.from("places").select("id,country_code,latitude,longitude").in("id", [...ids].slice(0, 1000)).order("id").limit(1000) : { data: [], error: null };
  if (places.error) throw new Error("Trip destination safety unavailable");
  const destinations: SafetyPoint[] = stops.flatMap(s => { const p = places.data?.find(p => p.id === s.place_id); return p ? [{ latitude: p.latitude, longitude: p.longitude, country_code: p.country_code, date: s.date }] : []; });
  const actual = pref?.gps_expires_at && Date.parse(pref.gps_expires_at) > Date.now() && pref.latitude !== null && pref.longitude !== null ? { latitude: pref.latitude, longitude: pref.longitude } : null;
  const parsed = alerts.data.flatMap(a => { const p = safetyAlertSchema.safeParse(a); return p.success ? [p.data] : []; });
  return { preferences: pref ? { ...pref, latitude: actual?.latitude ?? null, longitude: actual?.longitude ?? null } : null, rows: relevantAlerts(parsed, actual, destinations), history: history.data, trip_count: trips.data.length, limited: trips.data.length === 100 || alerts.data.length === 1000 || ids.size > 1000, route_status: "unavailable" as const };
});
const preferenceSchema = z.object({ consent: z.boolean(), latitude: z.number().min(-90).max(90).nullable(), longitude: z.number().min(-180).max(180).nullable(), include_trips: z.boolean(), language: z.enum(["en", "vi"]) }).refine(v => !v.consent || coordinatesSchema.safeParse(v).success, "Consented GPS required");
export const saveSafetyPreferences = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => preferenceSchema.parse(i)).handler(async ({ data, context }) => { const r = await context.supabase.rpc("save_travel_safety_preferences", { ...(data.latitude !== null ? { _latitude: data.latitude } : {}), ...(data.longitude !== null ? { _longitude: data.longitude } : {}), _consent: data.consent, _include_trips: data.include_trips, _language: data.language }); if (r.error) throw new Error("Safety preferences could not be saved"); return r.data; });
export const getFounderSafety = createServerFn({ method: "GET" }).middleware([requireFounder]).inputValidator(i => z.object({ page: z.number().int().min(0).max(10000) }).parse(i)).handler(async ({ context, data }) => {
  const [sources, alerts, history] = await Promise.all([context.supabase.from("travel_safety_sources").select("*").order("name").limit(100), context.supabase.rpc("founder_travel_safety_alerts", { _page: data.page }), context.supabase.from("travel_notification_history").select("id,notification_day,status,created_at").order("created_at", { ascending: false }).range(data.page * 25, data.page * 25 + 24)]);
  if (sources.error || alerts.error || history.error) throw new Error("Founder safety controls unavailable"); return { sources: sources.data, alerts: alerts.data, history: history.data };
});
export const saveFounderSafetySource = createServerFn({ method: "POST" }).middleware([requireFounder]).inputValidator(i => sourceEditSchema.parse(i)).handler(async ({ data, context }) => { const r = await context.supabase.rpc("save_travel_safety_source", { _values: data }); if (r.error) throw new Error(r.error.message); return r.data; });
export const saveFounderSafetyAlert = createServerFn({ method: "POST" }).middleware([requireFounder]).inputValidator(i => alertEditSchema.parse(i)).handler(async ({ data, context }) => { const { evidence, source_verified, ...values } = data; const r = await context.supabase.rpc("save_travel_safety_alert", { _values: values, _evidence: evidence }); if (r.error) throw new Error(r.error.message); return r.data; });
export const refreshFounderSafety = createServerFn({ method: "POST" }).middleware([requireFounder]).handler(async ({ context }) => { const { refreshSafetySources } = await import("./safety-refresh.server"); const results = await refreshSafetySources(); await context.supabase.rpc("audit_travel_safety_refresh"); return results; });