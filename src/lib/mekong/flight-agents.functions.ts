import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { COUNTRY_CODES } from "./countries";
import { flightAgentProfileSchema, quoteReplySchema, quoteRequestSchema } from "./flight-agents";

const iso = z.string().refine(c => COUNTRY_CODES.includes(c));

/** Public: approved, published flight agents that accept Pi and serve this route (max 5). */
export const getRouteAgents = createServerFn({ method: "GET" }).inputValidator(i => z.object({ origin: iso, destination: iso }).parse(i)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { matchAgents } = await import("./flight-agents");
  const { signPlacePhotos } = await import("./place-media.server");
  const profiles = await supabaseAdmin.from("flight_agent_profiles").select("place_id,departure_countries,destinations,airlines,accepts_pi,updated_at").eq("accepts_pi", true).contains("departure_countries", [data.origin]).limit(200);
  if (profiles.error || !profiles.data.length) return { agents: [] };
  const places = await supabaseAdmin.from("places").select("id,name,city,country_code,cover_path,reliable_rating,reliable_rating_count,updated_at,place_categories!inner(slug)")
    .in("id", profiles.data.map(p => p.place_id)).eq("is_published", true).eq("verified", true).eq("is_demo", false).is("deleted_at", null).eq("place_categories.slug", "flight-agents");
  if (places.error) return { agents: [] };
  const rows = places.data.flatMap(p => { const a = profiles.data.find(x => x.place_id === p.id); return a ? [{ ...a, name: p.name, city: p.city, country_code: p.country_code, cover_path: p.cover_path, rating: p.reliable_rating === null ? null : Number(p.reliable_rating), rating_count: p.reliable_rating_count ?? 0, updated_at: p.updated_at > a.updated_at ? p.updated_at : a.updated_at }] : []; });
  const top = matchAgents(rows, data.origin, data.destination);
  const covers = await signPlacePhotos(top.map(t => t.cover_path)).catch(() => ({} as Record<string, string>));
  return { agents: top.map(t => ({ place_id: t.place_id, name: t.name, city: t.city, country_code: t.country_code, airlines: t.airlines, rating: t.rating, rating_count: t.rating_count, cover_url: t.cover_path ? covers[t.cover_path] ?? null : null })) };
});

export const requestFlightQuote = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => quoteRequestSchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.rpc("request_flight_quote", { _agent: data.agent, _origin: data.origin, _destination: data.destination, _start: data.start_date, _end: data.end_date, _travelers: data.travelers, _option: data.option });
  if (r.error) throw new Error(r.error.message.includes("route") ? "This agent does not serve this route" : r.error.message.includes("Too many") ? "Too many quote requests today" : "Quote request failed");
  return { id: r.data };
});

const quoteColumns = "id,agent_place_id,origin,destination,start_date,end_date,travelers,flight_option,status,quote_pi,quote_fiat,quote_fiat_currency,valid_until,agent_note,created_at,updated_at,places(name)";
/** Customer's own quote requests (RLS: own rows only). */
export const getMyFlightQuotes = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const r = await context.supabase.from("flight_quote_requests").select(quoteColumns).eq("user_id", context.userId).order("created_at", { ascending: false }).limit(50);
  if (r.error) throw new Error("Quotes unavailable");
  return r.data;
});
/** Agent inbox for one owned, verified business (RLS also limits rows to the owner's places). */
export const getAgentQuoteInbox = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ place_id: z.uuid() }).parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from("flight_quote_requests").select(quoteColumns).eq("agent_place_id", data.place_id).order("created_at", { ascending: false }).limit(100);
  if (r.error) throw new Error("Inbox unavailable");
  return r.data;
});
export const replyFlightQuote = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => quoteReplySchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.rpc("reply_flight_quote", { _id: data.id, _pi: data.pi, _fiat: data.fiat as number, _currency: data.currency as string, _valid_until: data.valid_until, _note: data.note });
  if (r.error || r.data !== true) throw new Error("Quote could not be sent");
  return true;
});
export const respondFlightQuote = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ id: z.uuid(), accept: z.boolean() }).parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.rpc("respond_flight_quote", { _id: data.id, _accept: data.accept });
  if (r.error || r.data !== true) throw new Error("Quote could not be updated");
  return true;
});
/** Owner/founder edit of agent details; RLS enforces verified ownership and active account. */
export const getAgentProfile = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ place_id: z.uuid() }).parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from("flight_agent_profiles").select("place_id,departure_countries,destinations,airlines,accepts_pi").eq("place_id", data.place_id).maybeSingle();
  return r.data ?? null;
});
export const saveAgentProfile = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => flightAgentProfileSchema.parse(i)).handler(async ({ data, context }) => {
  const r = await context.supabase.from("flight_agent_profiles").upsert({ ...data, updated_at: new Date().toISOString() });
  if (r.error) throw new Error("Only the approved owner can edit agent details");
  return true;
});
