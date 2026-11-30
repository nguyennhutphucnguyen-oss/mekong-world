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
}