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
type Area={code:string;name:string;latitude:number;longitude:number};
async function cachedLookup<T>(key:string,days:number,run:()=>Promise<T|null>):Promise<T|null>{
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const cached=await supabaseAdmin.from("location_lookup_cache").select("payload").eq("cache_key",key).gt("expires_at",new Date().toISOString()).maybeSingle();
 if(cached.data?.payload)return cached.data.payload as T;
 const lease=await supabaseAdmin.rpc("claim_location_lookup");if(lease.error||!lease.data)return null;
 try{const value=await run();if(value!==null)await supabaseAdmin.from("location_lookup_cache").upsert({cache_key:key,payload:value as never,expires_at:new Date(Date.now()+days*86400000).toISOString()});return value;}catch{return null;}
}
/** Full list of the next administrative level inside one ISO 3166-2 area, from OpenStreetMap boundaries (Overpass), cached 30 days. */
export async function listLocalities(input:{province_code:string;language:string}):Promise<Area[]|null>{
 return cachedLookup<Area[]>(`areas:${input.province_code}:${input.language}`,30,async()=>{
  const q=`[out:json][timeout:25];area["ISO3166-2"="${input.province_code}"]->.a;rel(area.a)["boundary"="administrative"]["admin_level"~"^(5|6|7|8)$"];out tags center;`;
  for(const host of ["maps.mail.ru/osm/tools/overpass/api","overpass-api.de/api"]){
   try{
    const r=await fetch(`https://${host}/interpreter`,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":"MEKONG WORLD business location"},body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(30000),redirect:"manual"});if(!r.ok)continue;
    const els=z.object({elements:z.array(z.object({id:z.number(),tags:z.record(z.string(),z.string()).default({}),center:z.object({lat:z.number(),lon:z.number()}).optional()}))}).parse(await r.json()).elements.filter(e=>e.center&&e.tags["name"]);
    const levels=[...new Set(els.map(e=>Number(e.tags["admin_level"])))].sort((a,b)=>a-b),level=levels.find(l=>els.filter(e=>Number(e.tags["admin_level"])===l).length>=2)??levels[0];
    return els.filter(e=>Number(e.tags["admin_level"])===level).map(e=>({code:`osm:r${e.id}`,name:e.tags[`name:${input.language}`]||e.tags["name"]!,latitude:e.center!.lat,longitude:e.center!.lon})).sort((a,b)=>a.name.localeCompare(b.name,input.language));
   }catch{/* next mirror */}
  }
  return null;
 });
}
const hitSchema=z.array(z.object({lat:z.string(),lon:z.string(),display_name:z.string(),addresstype:z.string().optional(),address:z.record(z.string(),z.string()).default({})}));
/** Geocode a full street address: house number first, then the street in that ward, then the ward centre. */
export async function geocodeAddress(input:{country:string;province:string;ward:string;address:string;language:string}){
 const street=input.address.replace(/^\s*(số\s*)?[\d/\-a-zA-Z]*\d[\d/\-a-zA-Z]*[,\s]+/i,"").trim();
 return cachedLookup<{latitude:number;longitude:number;label:string;precision:"house"|"street"|"ward"}>(`geo:${input.country}:${fold(input.province)}:${fold(input.ward)}:${fold(input.address)}:${input.language}`,30,async()=>{
  const ask=async(q:string)=>{const url=new URL("https://nominatim.openstreetmap.org/search");url.search=new URLSearchParams({format:"jsonv2",q,countrycodes:input.country.toLowerCase(),addressdetails:"1",limit:"1","accept-language":input.language}).toString();
   const r=await fetch(url,{headers:{"User-Agent":"MEKONG WORLD business address geocoding",Accept:"application/json"},signal:AbortSignal.timeout(5000),redirect:"manual"});if(!r.ok)return null;return hitSchema.parse(await r.json())[0]??null;};
  const tiers:[string,"house"|"street"|"ward"][]=[[`${input.address}, ${input.ward}, ${input.province}`,"house"],...(street&&street!==input.address?[[`${street}, ${input.ward}, ${input.province}`,"street"] as [string,"street"]]:[]),[`${input.ward}, ${input.province}`,"ward"]];
  for(const [q,precision] of tiers){const h=await ask(q);if(h){const p=precision==="house"&&!h.address["house_number"]?(h.address["road"]?"street":"ward"):precision;return {latitude:Number(h.lat),longitude:Number(h.lon),label:h.display_name,precision:p};}await new Promise(r=>setTimeout(r,1100));}
  return null;
 });
}
export type AddressCandidate={latitude:number;longitude:number;label:string;precision:"house"|"street"|"ward"};
// AI normalizes the typed address into 2–3 query variants; OSM geocodes them inside the chosen province only.
export async function checkAddress(input:{country:string;province:string;ward:string;address:string;language:string}):Promise<{normalized:string;results:AddressCandidate[]}>{
 let normalized=input.address,variants:string[]=[];
 try{
  const {streamChatCompletion}=await import("@lovable.dev/ai-gateway");const {JOURNEY_AI_MODEL}=await import("./journey-ai.server");
  const stream=await streamChatCompletion({model:JOURNEY_AI_MODEL,max_tokens:400,response_format:{type:"json_object"},messages:[{role:"system",content:"You normalize street addresses for OpenStreetMap geocoding. Fix spelling and missing diacritics, expand abbreviations (P., Q., TP., Đ., KP.), interpret Vietnamese alley numbers like '373/4' as house 4 in alley (hẻm/kiệt/ngõ) 373 of the street, and consider old/new street names. Never invent a street. Reply JSON {\"normalized\":string,\"variants\":string[]} with 2-3 short street-level queries (house number + street only, no ward/province)."},{role:"user",content:JSON.stringify(input)}]});
  let text="";for await(const c of stream)for(const ch of c.choices??[])text+=ch.delta?.content??"";
  const p=z.object({normalized:z.string().max(300),variants:z.array(z.string().max(200)).max(3)}).parse(JSON.parse(text));normalized=p.normalized||normalized;variants=p.variants;
 }catch(e){console.warn("Address AI unavailable",e instanceof Error?e.name:"error");}
 const qs=[...new Set([input.address,...variants].map(s=>s.trim()).filter(Boolean))].slice(0,4),prov=fold(input.province),out:AddressCandidate[]=[];
 const ask=async(q:string)=>{const url=new URL("https://nominatim.openstreetmap.org/search");url.search=new URLSearchParams({format:"jsonv2",q,countrycodes:input.country.toLowerCase(),addressdetails:"1",limit:"3","accept-language":input.language}).toString();
  const r=await fetch(url,{headers:{"User-Agent":"MEKONG WORLD business address check",Accept:"application/json"},signal:AbortSignal.timeout(6000),redirect:"manual"});if(!r.ok)throw new Error("network");return hitSchema.parse(await r.json());};
 const add=(hits:z.infer<typeof hitSchema>,fallback:"house"|"street"|"ward")=>{for(const h of hits){const st=fold(h.address["state"]??h.address["province"]??h.address["city"]??"");if(prov&&st&&!st.includes(prov)&&!prov.includes(st)&&!fold(h.display_name).includes(prov))continue;
  const precision=fallback==="ward"?"ward":h.address["house_number"]?"house":h.address["road"]?"street":"ward";const lat=Number(h.lat),lon=Number(h.lon);
  if(!out.some(o=>Math.abs(o.latitude-lat)<1e-4&&Math.abs(o.longitude-lon)<1e-4))out.push({latitude:lat,longitude:lon,label:h.display_name,precision});}};
 for(const q of qs){add(await ask(`${q}, ${input.ward}, ${input.province}`),"house");if(out.some(o=>o.precision==="house"))break;await new Promise(r=>setTimeout(r,1100));}
 if(!out.length)add(await ask(`${input.ward}, ${input.province}`),"ward");
 const rank={house:0,street:1,ward:2};out.sort((a,b)=>rank[a.precision]-rank[b.precision]);
 return {normalized,results:out.slice(0,4)};
}
