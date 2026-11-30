import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
const checkinInput = z.object({
  place_id: z.uuid(), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(100000), captured_at: z.iso.datetime(), nonce: z.uuid(),
}).strict();
export const checkInAtPlace = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator((i) => checkinInput.parse(i)).handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("record_place_checkin", { _place: data.place_id, _lat: data.latitude, _lng: data.longitude, _accuracy: data.accuracy, _captured_at: data.captured_at, _nonce: data.nonce });
    if (r.error) throw new Error("Check-in is unavailable right now");
    return r.data as { result: string; count?: number; distance?: number; status?: string };
  });
export const getMyExplorer = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const [c, v, a] = await Promise.all([
    context.supabase.from("place_checkins").select("id,place_id,status,country_code,locality,created_at,places(name,name_vi)").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(1000),
    context.supabase.rpc("my_reward_visibility"),
    context.supabase.from("checkin_appeals").select("checkin_id,resolved").eq("user_id", context.userId).eq("resolved", false),
  ]);
  if (c.error) throw new Error("Passport unavailable");
  return { checkins: c.data, showRewards: v.data === true, openAppeals: (a.data ?? []).map((x) => x.checkin_id) };
});
export const appealCheckin = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator((i) => z.object({ id: z.uuid(), reason: z.string().trim().min(10).max(1000) }).parse(i)).handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("appeal_place_checkin", { _id: data.id, _reason: data.reason });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
export const getFounderCheckins = createServerFn({ method: "GET" }).middleware([requireFounder])
  .inputValidator((i) => z.object({ page: z.number().int().min(0).max(10000), status: z.enum(["flagged", "verified", "revoked"]) }).parse(i)).handler(async ({ data, context }) => {
    const r = await context.supabase.from("place_checkins").select("id,user_id,status,signals,distance_m,accuracy_m,review_note,created_at,places(name),profiles(username,handle),checkin_appeals(reason,resolved)", { count: "exact" })
      .eq("status", data.status).order("created_at", { ascending: false }).range(data.page * 20, data.page * 20 + 19);
    if (r.error) throw new Error("Check-ins unavailable");
    return { rows: r.data, total: r.count ?? 0 };
  });
export const reviewCheckin = createServerFn({ method: "POST" }).middleware([requireFounder])
  .inputValidator((i) => z.object({ id: z.uuid(), status: z.enum(["verified", "revoked"]), note: z.string().trim().max(1000) }).parse(i)).handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("review_place_checkin", { _id: data.id, _status: data.status, _note: data.note });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
