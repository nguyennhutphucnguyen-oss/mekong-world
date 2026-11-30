import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { journeySchema, referenceSchema, insightSchema } from "./journey";

export const getMyJourneys=createServerFn({method:"GET"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({page:z.number().int().min(0).max(10000).default(0)}).parse(i)).handler(async({data,context})=>{
  const r=await context.supabase.from("journeys").select("*",{count:"exact"}).eq("user_id",context.userId).order("updated_at",{ascending:false}).order("id").range(data.page*20,data.page*20+19);
  if(r.error)throw new Error("Trips unavailable");return {rows:r.data.map(j=>journeySchema.parse(j)),total:r.count??0};
});
export const saveMyJourney=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>journeySchema.parse(i)).handler(async({data,context})=>{
  const r=await context.supabase.rpc("save_journey",{_values:data});if(r.error)throw new Error(r.error.message);return r.data;
});
export const deleteMyJourney=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({id:z.uuid(),revision:z.number().int().min(1)}).parse(i)).handler(async({data,context})=>{
  const r=await context.supabase.rpc("delete_journey",{_id:data.id,_revision:data.revision});if(r.error)throw new Error(r.error.message);return r.data;
});
export const getTravelReferences=createServerFn({method:"GET"}).inputValidator(i=>z.object({country:z.string().regex(/^[A-Z]{2}$/).optional(),kind:z.enum(["culture","hospital","pharmacy","transport"]).optional()}).parse(i)).handler(async({data})=>{
  const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_PUBLISHABLE_KEY"];if(!url||!key)throw new Error("Travel sources unavailable");
  const {publicDatabase}=await import("./public-db.server");const db=publicDatabase(url,key);
  let query=db.from("travel_references").select("id,kind,country_code,city,locality,place_id,name,body,translations,source_url,latitude,longitude,phone,verified_at,expires_at,active").eq("active",true).gte("expires_at",new Date().toISOString().slice(0,10));
  if(data.country)query=query.eq("country_code",data.country);if(data.kind)query=query.eq("kind",data.kind);
  const r=await query.order("verified_at",{ascending:false}).order("id").limit(500);if(r.error)throw new Error("Travel sources unavailable");return r.data;
});
export const claimCultureGuide=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.uuid().parse(i)).handler(async({data,context})=>{
  const r=await context.supabase.rpc("claim_culture_guide",{_id:data});if(r.error)throw new Error("Culture acknowledgement unavailable");return r.data;
});
export const getFounderTravelReferences=createServerFn({method:"GET"}).middleware([requireFounder]).inputValidator(i=>z.object({page:z.number().int().min(0).max(10000)}).parse(i)).handler(async({data,context})=>{
  const r=await context.supabase.rpc("founder_travel_references",undefined, {count:"exact"}).select("*").range(data.page*25,data.page*25+24);if(r.error)throw new Error("Travel references unavailable");return {rows:r.data,total:r.count??0};
});
export const saveFounderTravelReference=createServerFn({method:"POST"}).middleware([requireFounder]).inputValidator(i=>referenceSchema.parse(i)).handler(async({data,context})=>{
  const {official_source_verified,...fields}=data;const r=await context.supabase.rpc("save_travel_reference",{_values:fields});if(r.error)throw new Error(r.error.message);return r.data;
});
export const getBusinessInsight=createServerFn({method:"GET"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({place_id:z.uuid(),days:z.union([z.literal(7),z.literal(30),z.literal(90)])}).parse(i)).handler(async({data,context})=>{
  const r=await context.supabase.rpc("get_business_insight",{_place:data.place_id,_days:data.days});if(r.error)throw new Error("Verified business owner or founder access required");return insightSchema.parse(r.data);
});
// Public, narrow telemetry only. Guest sessions are random, optional, and never reward evidence.
export const recordBusinessEvent=createServerFn({method:"POST"}).inputValidator(i=>z.object({place_id:z.uuid(),kind:z.enum(["view","directions"]),session:z.uuid()}).parse(i)).handler(async({data})=>{
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const bearer=getRequestHeader("Authorization")?.replace(/^Bearer /i,"");let userId:string|null=null;
  if(bearer){const r=await supabaseAdmin.auth.getUser(bearer);if(r.error||!r.data.user)return false;userId=r.data.user.id;}
  const day=new Date().toISOString().slice(0,10);
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(`${userId??data.session}:${data.place_id}:${day}`));
  const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  const r=await supabaseAdmin.rpc("record_business_event",{_place:data.place_id,_kind:data.kind,_session_hash:hash,...(userId?{_user:userId}:{})});
  if(r.error)return false;return r.data;
});
export const getNearbyTravelCare=createServerFn({method:"GET"}).inputValidator(i=>z.object({latitude:z.number().min(-90).max(90),longitude:z.number().min(-180).max(180),consent:z.literal(true)}).parse(i)).handler(async({data})=>{
  const {lookupCare}=await import("./travel-care.server");return lookupCare(data.latitude,data.longitude);
});
export const getJourneyPlaces=createServerFn({method:"GET"}).inputValidator(i=>z.array(z.uuid()).max(50).parse(i)).handler(async({data})=>{
  if(!data.length)return [];
  const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_PUBLISHABLE_KEY"];if(!url||!key)throw new Error("Destinations unavailable");
  const {publicDatabase}=await import("./public-db.server");const db=publicDatabase(url,key);
  const r=await db.from("places").select("*").in("id",data).eq("is_published",true).is("deleted_at",null).order("id").limit(50);
  if(r.error)throw new Error("Destinations unavailable");const {signPlacePhotos}=await import("./place-media.server");const photos=await signPlacePhotos(r.data.map(p=>p.cover_path));
  return r.data.map(p=>({...p,cover_url:p.cover_path?photos[p.cover_path]??null:null}));
});