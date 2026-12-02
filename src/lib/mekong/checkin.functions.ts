import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
const checkinInput = z.object({
  place_id: z.uuid().optional(), reference_id: z.string().regex(/^(wd:Q\d+|osm:[nwr]\d+)$/).optional(), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(100000), captured_at: z.iso.datetime(), nonce: z.uuid(),
}).strict().refine((v) => !!v.place_id !== !!v.reference_id, "Choose one place");
export const checkInAtPlace = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator((i) => checkinInput.parse(i)).handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("record_explorer_checkin", { _place: (data.place_id ?? null) as unknown as string, _ref: (data.reference_id ?? null) as unknown as string, _lat: data.latitude, _lng: data.longitude, _accuracy: data.accuracy, _captured_at: data.captured_at, _nonce: data.nonce });
    if (r.error) throw new Error("Check-in is unavailable right now");
    return r.data as { result: string; count?: number; distance?: number; status?: string };
  });
export const getMyExplorer = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const [c, v, a] = await Promise.all([
    context.supabase.from("explorer_checkins").select("id,place_id,reference_id,canonical_key,status,country_code,locality,created_at,places(name,name_vi),reference_places(name,name_en)").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(1000),
    context.supabase.rpc("my_reward_visibility"),
    context.supabase.from("explorer_checkin_appeals").select("checkin_id,resolved").eq("user_id", context.userId).eq("resolved", false),
  ]);
  if (c.error) throw new Error("Passport unavailable");
  return { checkins: c.data, showRewards: v.data === true, openAppeals: (a.data ?? []).map((x) => x.checkin_id) };
});
export const appealCheckin = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator((i) => z.object({ id: z.uuid(), reason: z.string().trim().min(10).max(1000) }).parse(i)).handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("appeal_explorer_checkin", { _id: data.id, _reason: data.reason });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
export const getFounderCheckins = createServerFn({ method: "GET" }).middleware([requireFounder])
  .inputValidator((i) => z.object({ page: z.number().int().min(0).max(10000), status: z.enum(["flagged", "verified", "revoked"]) }).parse(i)).handler(async ({ data, context }) => {
    const r = await context.supabase.from("explorer_checkins").select("id,user_id,status,signals,distance_m,accuracy_m,review_note,created_at,places(name),reference_places(name),profiles(username,handle:public_handle),explorer_checkin_appeals(reason,resolved)", { count: "exact" }).not("canonical_key", "like", "merged:%")
      .eq("status", data.status).order("created_at", { ascending: false }).range(data.page * 20, data.page * 20 + 19);
    if (r.error) throw new Error("Check-ins unavailable");
    return { rows: r.data, total: r.count ?? 0 };
  });
export const reviewCheckin = createServerFn({ method: "POST" }).middleware([requireFounder])
  .inputValidator((i) => z.object({ id: z.uuid(), status: z.enum(["verified", "revoked"]), note: z.string().trim().max(1000) }).parse(i)).handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("review_explorer_checkin", { _id: data.id, _status: data.status, _note: data.note });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
/** Candidate places near a fresh consented fix; the check-in itself is re-validated server-side. Coordinates are not stored. */
export const getNearbyCheckinPlaces = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
  .inputValidator((i) => z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }).strict().parse(i)).handler(async ({ data, context }) => {
    const { ensureReferenceCell } = await import("./reference-sync.server");
    await ensureReferenceCell(data.latitude, data.longitude).catch(() => undefined);
    const d = 0.01, box = { la: [data.latitude - d, data.latitude + d], lo: [data.longitude - d, data.longitude + d] };
    const [refs, places] = await Promise.all([
      context.supabase.from("reference_places").select("id,name,name_en,kind,latitude,longitude,source_url,canonical_ref").is("canonical_ref", null).gte("latitude", box.la[0]).lte("latitude", box.la[1]).gte("longitude", box.lo[0]).lte("longitude", box.lo[1]).limit(50),
      context.supabase.from("places").select("id,name,name_vi,latitude,longitude,reference_id").eq("is_published", true).eq("is_demo", false).is("deleted_at", null).gte("latitude", box.la[0]).lte("latitude", box.la[1]).gte("longitude", box.lo[0]).lte("longitude", box.lo[1]).limit(50),
    ]);
    const dist = (a: number, b: number) => Math.round(Math.hypot((a - data.latitude) * 111320, (b - data.longitude) * 111320 * Math.cos((data.latitude * Math.PI) / 180)));
    const linked = new Set((places.data ?? []).map((p) => p.reference_id).filter(Boolean));
    return [
      ...(places.data ?? []).map((p) => ({ key: `place:${p.id}`, place_id: p.id, reference_id: undefined, name: p.name, name_vi: p.name_vi, source_url: null as string | null, distance: dist(p.latitude!, p.longitude!) })),
      ...(refs.data ?? []).filter((r) => !linked.has(r.id)).map((r) => ({ key: r.id, place_id: undefined, reference_id: r.id, name: r.name_en || r.name, name_vi: r.name, source_url: r.source_url, distance: dist(r.latitude, r.longitude) })),
    ].filter((p) => p.distance <= 1000).sort((a, b) => a.distance - b.distance).slice(0, 8);
  });
/** Composer check-in search restricted to one country, ranked app places → cities → landmarks → POIs, with a cross-country hint. */
export const searchCheckinPlaces = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ q: z.string().trim().min(2).max(120), country: z.string().regex(/^[A-Z]{2}$/), language: z.enum(["en", "vi"]) }).parse(i))
  .handler(async ({ data }) => {
    const { searchCheckin } = await import("./checkin-search.server");
    const { rankCheckinRows, popularMatches, crossCountryHint } = await import("./checkin-search");
    const local = await searchCheckin(data.q, data.country, data.language);
    const rows = rankCheckinRows([...popularMatches(data.q, data.country), ...local.rows], data.q, data.country).slice(0, 10);
    let hint = rows.length ? null : crossCountryHint(data.q, data.country);
    if (!rows.length && !hint && !local.unavailable) { const world = await searchCheckin(data.q, null, data.language, 3); hint = world.rows.find(r => r.country !== data.country && (r.kind === "city" || r.kind === "landmark" || r.kind === "region")) ?? null; }
    return { rows, hint, unavailable: local.unavailable };
  });
