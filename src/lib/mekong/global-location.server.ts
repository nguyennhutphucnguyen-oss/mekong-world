import { z } from "zod";
import { COUNTRY_CODES } from "./countries";
const resultSchema=z.object({country:z.string(),region:z.string(),city:z.string(),locality:z.string(),address:z.string().default(""),source:z.literal("OpenStreetMap"),checked_at:z.string()});
export async function lookupLocation(input:{latitude:number;longitude:number;language:string}){
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const latitude=Math.round(input.latitude*1000)/1000,longitude=Math.round(input.longitude*1000)/1000;
 const key=`${latitude}:${longitude}:${input.language}`;
 const cached=await supabaseAdmin.from("location_lookup_cache").select("payload").eq("cache_key",key).gt("expires_at",new Date().toISOString()).maybeSingle();
 const parsed=resultSchema.safeParse(cached.data?.payload);if(parsed.success)return parsed.data;
 const lease=await supabaseAdmin.rpc("claim_location_lookup");if(lease.error||!lease.data)return null;
 try{
 const url=new URL("https://nominatim.openstreetmap.org/reverse");url.search=new URLSearchParams({format:"jsonv2",lat:String(latitude),lon:String(longitude),zoom:"18","accept-language":input.language}).toString();
 const response=await fetch(url,{headers:{"User-Agent":"MEKONG WORLD consented location lookup",Accept:"application/json"},signal:AbortSignal.timeout(5000),redirect:"manual"});if(!response.ok)return null;
 const data=z.object({address:z.record(z.string(),z.string())}).parse(await response.json());const a=data.address,country=(a["country_code"]??"").toUpperCase();if(!COUNTRY_CODES.includes(country))return null;
 const value={country,region:a["state"]??a["province"]??a["region"]??"",city:a["city"]??a["town"]??a["village"]??a["municipality"]??"",locality:a["suburb"]??a["neighbourhood"]??a["city_district"]??"",address:[a["house_number"],a["road"]??a["pedestrian"]??a["residential"]].filter(Boolean).join(" "),source:"OpenStreetMap" as const,checked_at:new Date().toISOString()};
 await supabaseAdmin.from("location_lookup_cache").upsert({cache_key:key,payload:value,expires_at:new Date(Date.now()+7*86400000).toISOString()});return value;
 }catch{return null;}
}const fold=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase().replace(/^(tinh|thanh pho|tp\.?|province of|state of)\s+/,"").trim();
const searchSchema=z.array(z.object({name:z.string(),lat:z.string(),lon:z.string(),osm_type:z.string().optional(),osm_id:z.number().optional(),address:z.record(z.string(),z.string()).default({})}));
/** Ward/commune search inside one province via OpenStreetMap Nominatim; shares the lookup cache and 1 request/s lease. */
export async function searchLocalities(input:{country:string;province:string;query:string;language:string}){
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const key=`area:${input.country}:${fold(input.province)}:${fold(input.query)}:${input.language}`;
 const cached=await supabaseAdmin.from("location_lookup_cache").select("payload").eq("cache_key",key).gt("expires_at",new Date().toISOString()).maybeSingle();
 const rows=z.array(z.object({code:z.string(),name:z.string(),latitude:z.number(),longitude:z.number()}));
 const hit=rows.safeParse(cached.data?.payload);if(hit.success)return hit.data;
 const lease=await supabaseAdmin.rpc("claim_location_lookup");if(lease.error||!lease.data)return null;
 try{
  const url=new URL("https://nominatim.openstreetmap.org/search");url.search=new URLSearchParams({format:"jsonv2",q:`${input.query}, ${input.province}`,countrycodes:input.country.toLowerCase(),addressdetails:"1",limit:"15","accept-language":input.language}).toString();
  const response=await fetch(url,{headers:{"User-Agent":"MEKONG WORLD business location search",Accept:"application/json"},signal:AbortSignal.timeout(5000),redirect:"manual"});if(!response.ok)return null;
  const p=fold(input.province),seen=new Set<string>();
  const value=searchSchema.parse(await response.json()).filter(r=>{const a=r.address;return [a["state"],a["province"],a["city"],a["region"]].some(v=>v&&(fold(v).includes(p)||p.includes(fold(v))));})
   .map(r=>({code:`osm:${(r.osm_type??"n")[0]}${r.osm_id??""}`,name:r.name||r.address["suburb"]||r.address["quarter"]||"",latitude:Number(r.lat),longitude:Number(r.lon)}))
   .filter(r=>r.name&&!seen.has(fold(r.name))&&seen.add(fold(r.name))).slice(0,10);
  await supabaseAdmin.from("location_lookup_cache").upsert({cache_key:key,payload:value,expires_at:new Date(Date.now()+7*86400000).toISOString()});return value;
 }catch{return null;}
}
