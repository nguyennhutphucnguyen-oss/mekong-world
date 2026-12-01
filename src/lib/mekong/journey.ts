import { z } from "zod";
import { countrySchema, distanceKm, seasonalAvailable } from "./global-places";
import { FIAT_CODES } from "./currency-codes";
import { storedAiPlanSchema } from "./journey-ai";

const text = (max: number) => z.string().trim().max(max);
export const officialUrl = z.string().max(1500).refine(value => {
  try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password && u.hostname.includes(".") && !/^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[)/.test(u.hostname); } catch { return false; }
}, "Use a public HTTPS official source link");
const currency = z.string().refine(c => FIAT_CODES.includes(c), "Choose a fiat currency");
export const TRANSPORT = ["walk", "bike", "drive", "transit", "rail", "flight", "boat", "ride"] as const;
export const stopSchema = z.object({
  place_id: z.uuid(), date: z.iso.date(), duration_hours: z.number().min(.25).max(720),
  transport: z.enum(TRANSPORT), estimated_cost: z.number().min(0).max(1e9).nullable(), currency_code: currency,
  cost_source: z.enum(["personal_estimate", "official_quote"]), source_url: z.union([z.literal(""), officialUrl]),
  quoted_at: z.iso.date().nullable(), note: text(1000),
}).refine(s => s.cost_source !== "official_quote" || (s.source_url !== "" && s.quoted_at !== null && s.quoted_at <= new Date().toISOString().slice(0,10)), "A quoted cost requires its official source and a non-future quote date");
/** A day-by-day activity: a sourced Wikidata reference or the traveller's own custom entry. Costs are never inferred. */
export const activitySchema = z.object({
  ref_id: z.string().regex(/^(Q\d{1,12}|custom-[0-9a-f-]{36})$/), name: text(150).min(1), kind: z.string().max(20), date: z.iso.date(),
  estimated_cost: z.number().min(0).max(1e9).nullable(), currency_code: currency, note: text(500),
  source_url: z.string().max(200), latitude: z.number().min(-90).max(90).nullable(), longitude: z.number().min(-180).max(180).nullable(),
}).refine(a => a.ref_id.startsWith("custom-") || /^https:\/\/www\.wikidata\.org\/entity\/Q\d+$/.test(a.source_url), "Reference activities keep their Wikidata source");
export type JourneyActivity = z.infer<typeof activitySchema>;
export const journeySchema = z.object({
  id: z.uuid().nullable(), revision: z.number().int().min(0), title: text(120).min(1),
  start_date: z.iso.date(), end_date: z.iso.date(), travelers: z.number().int().min(1).max(100),
  budget: z.number().min(0).max(1e9).nullable(), currency_code: currency, stops: z.array(stopSchema).max(50),
  interests: z.array(z.enum(["heritage","nature","culture","food","relax"])).max(5).default([]),
  nationality: z.string().regex(/^[A-Z]{2}$/).nullable().default(null), destination_country: z.string().regex(/^[A-Z]{2}$/).nullable().default(null),
  activities: z.array(activitySchema).max(150).default([]),
  ai_plan: z.lazy(() => storedAiPlanSchema).nullable().catch(null).default(null),
}).superRefine((j,ctx) => {
  if(j.end_date < j.start_date) ctx.addIssue({code:"custom",message:"End date must not precede start date"});
  if(new Set(j.stops.map(s=>s.place_id)).size !== j.stops.length) ctx.addIssue({code:"custom",message:"A selected destination cannot be duplicated"});
  if(j.stops.some(s=>s.date < j.start_date || s.date > j.end_date)) ctx.addIssue({code:"custom",message:"Every destination date must be within your trip"});
  if(j.activities.some(a=>a.date < j.start_date || a.date > j.end_date)) ctx.addIssue({code:"custom",message:"Every activity date must be within your trip"});
});
export type Journey = z.infer<typeof journeySchema>;
export type JourneyStop = z.infer<typeof stopSchema>;
export function tripDays(start: string, end: string) { return Math.round((Date.parse(end+"T00:00:00Z")-Date.parse(start+"T00:00:00Z"))/86400000)+1; }
export function estimateTotals(stops: JourneyStop[]) {
  const totals: Record<string,number> = {}; for(const s of stops) if(s.estimated_cost !== null) totals[s.currency_code]=(totals[s.currency_code]??0)+s.estimated_cost;
  return { totals, unknown: stops.filter(s=>s.estimated_cost===null).length };
}
export function addSelectedStop(stops: JourneyStop[], stop: JourneyStop) { return stops.some(s=>s.place_id===stop.place_id)?stops:[...stops,stop]; }
export type Recommendation = { id:string; business_status:string; status_as_of:string|null; season_months:number[]; latest_experience:string|null; reliable_rating:number|null; reliable_rating_count:number; category:string };
export function suggestExperiences<T extends Recommendation>(places:T[], selected:string[], date:string) {
  const month=Number(date.slice(5,7));
  return places.filter(p=>!selected.includes(p.id)&&p.business_status!=="permanently_closed"&&p.business_status!=="temporarily_closed"&&seasonalAvailable(p.season_months,month)!==false)
    .sort((a,b)=> Number(b.latest_experience!==null)-Number(a.latest_experience!==null)||(b.latest_experience??"").localeCompare(a.latest_experience??"")||b.reliable_rating_count-a.reliable_rating_count||(b.reliable_rating??0)-(a.reliable_rating??0)||Number(["culture","festivals"].includes(b.category))-Number(["culture","festivals"].includes(a.category)));
}
export function guidanceMatches(g:{place_id:string|null;country_code:string;city:string;locality:string},p:{id:string;country_code:string;city:string;locality:string}) {
  return g.place_id ? g.place_id===p.id : g.country_code===p.country_code && (!g.city||g.city===p.city) && (!g.locality||g.locality===p.locality);
}
export function arrived(origin:{latitude:number;longitude:number},place:{latitude:number|null;longitude:number|null}) {
  return place.latitude!==null&&place.longitude!==null&&distanceKm(origin,{latitude:place.latitude,longitude:place.longitude})<=.5;
}
export const referenceSchema=z.object({
  id:z.uuid().nullable(),revision:z.number().int().min(0),kind:z.enum(["culture","hospital","pharmacy","transport"]),country_code:countrySchema,
  city:text(100),locality:text(100),place_id:z.uuid().nullable(),name:text(150).min(1),body:text(4000),translations:z.record(z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/),text(4000)),
  source_url:officialUrl,latitude:z.number().min(-90).max(90).nullable(),longitude:z.number().min(-180).max(180).nullable(),
  phone:z.string().regex(/^$|^\+?[0-9][0-9 -]{5,24}$/),verified_at:z.iso.date(),expires_at:z.iso.date(),active:z.boolean(),review_note:text(1000).min(10),official_source_verified:z.literal(true),
}).superRefine((r,ctx)=>{
  if((r.latitude===null)!==(r.longitude===null)||(["hospital","pharmacy"].includes(r.kind)&&r.latitude===null))ctx.addIssue({code:"custom",message:"Care records require both verified coordinates"});
  if(r.kind!=="hospital"&&r.phone)ctx.addIssue({code:"custom",message:"Only verified hospital hotlines are supported"});
  if(r.verified_at>new Date().toISOString().slice(0,10)||r.expires_at<r.verified_at)ctx.addIssue({code:"custom",message:"Invalid source review dates"});
  if(r.kind==="culture"&&!r.body)ctx.addIssue({code:"custom",message:"Verified cultural guidance is required"});
});
export function verifiedHotline(r:{kind:string;phone:string;active:boolean;expires_at:string},today:string) { return r.kind==="hospital"&&r.active&&r.expires_at>=today&&/^\+?[0-9][0-9 -]{5,24}$/.test(r.phone)?`tel:${r.phone.replace(/[ -]/g,"")}`:null; }
export function mapsDirections(latitude:number,longitude:number,mode="driving") { const u=new URL("https://www.google.com/maps/dir/");u.search=new URLSearchParams({api:"1",destination:`${latitude},${longitude}`,travelmode:mode}).toString();return u.toString(); }
export const insightSchema=z.object({views:z.number().nullable(),directions:z.number().nullable(),saves:z.number().nullable(),rating:z.number().nullable(),rating_count:z.number(),trend:z.array(z.object({day:z.string(),views:z.number(),directions:z.number()})),days:z.number(),as_of:z.string()});
/** Days of a trip as ISO dates (bounded to 60 for display/drafting). */
export function tripDates(start: string, end: string) { const n=Math.min(60,Math.max(0,tripDays(start,end))); return Array.from({length:n},(_,i)=>new Date(Date.parse(start+"T00:00:00Z")+i*86400000).toISOString().slice(0,10)); }
/** Group + per-person totals per currency from stops and activities; unknown costs are counted, never guessed. */
export function journeyBudget(stops: JourneyStop[], activities: JourneyActivity[], travelers: number) {
  const totals: Record<string,number> = {}; let unknown=0;
  for (const c of [...stops, ...activities]) { if (c.estimated_cost===null) { unknown++; continue; } totals[c.currency_code]=(totals[c.currency_code]??0)+c.estimated_cost; }
  const perPerson = Object.fromEntries(Object.entries(totals).map(([k,v])=>[k, v/Math.max(1,travelers)]));
  return { totals, perPerson, unknown };
}
/** Move an activity within its day (offset −1/+1) or to another date, preserving all other order. */
export function moveActivity(list: JourneyActivity[], index: number, offset: -1 | 1) {
  const a=list[index]; if(!a) return list; const sameDay=list.map((x,i)=>[x,i] as const).filter(([x])=>x.date===a.date).map(([,i])=>i);
  const pos=sameDay.indexOf(index), target=sameDay[pos+offset]; if(target===undefined) return list;
  const next=[...list]; next[index]=list[target]!; next[target]=a; return next;
}
