import { z } from "zod";
const careRows=z.array(z.object({id:z.string(),name:z.string(),kind:z.enum(["hospital","pharmacy"]),latitude:z.number(),longitude:z.number(),source_url:z.string()}));
export async function lookupCare(latitude:number,longitude:number) {
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const lat=Math.round(latitude*1000)/1000,lon=Math.round(longitude*1000)/1000,key=`care:${lat}:${lon}`;
  const cached=await supabaseAdmin.from("location_lookup_cache").select("payload").eq("cache_key",key).gt("expires_at",new Date().toISOString()).maybeSingle();
  const saved=z.object({rows:careRows,checked_at:z.string(),limited:z.boolean()}).safeParse(cached.data?.payload);if(saved.success)return {...saved.data,unavailable:false};
  const lease=await supabaseAdmin.rpc("claim_location_lookup");if(lease.error||!lease.data)return {rows:[],checked_at:null,limited:false,unavailable:true};
  try {
    const response=await fetch("https://overpass-api.de/api/interpreter",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json"},body:new URLSearchParams({data:`[out:json][timeout:8];nwr[amenity~"^(hospital|pharmacy)$"](around:10000,${lat},${lon});out center 100;`}),signal:AbortSignal.timeout(10000),redirect:"manual"});
    if(!response.ok||!response.body)return {rows:[],checked_at:null,limited:false,unavailable:true};
    const reader=response.body.getReader();const chunks:Uint8Array[]=[];let bytes=0;
    while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>2e6){await reader.cancel();throw new Error("Response too large");}chunks.push(part.value);}
    const buffer=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.byteLength;}
    const parsed=z.object({elements:z.array(z.object({type:z.enum(["node","way","relation"]),id:z.number(),lat:z.number().optional(),lon:z.number().optional(),center:z.object({lat:z.number(),lon:z.number()}).optional(),tags:z.record(z.string(),z.string()).optional()})).max(100)}).parse(JSON.parse(new TextDecoder().decode(buffer)));
    const rows=parsed.elements.flatMap(e=>{const latitude=e.lat??e.center?.lat,longitude=e.lon??e.center?.lon,kind=e.tags?.["amenity"],name=e.tags?.["name"]??e.tags?.["name:en"];return latitude!==undefined&&longitude!==undefined&&name&&(kind==="hospital"||kind==="pharmacy")?[{id:`${e.type}/${e.id}`,name,kind,latitude,longitude,source_url:`https://www.openstreetmap.org/${e.type}/${e.id}`}]:[];});
    const value={rows:careRows.parse(rows),checked_at:new Date().toISOString(),limited:parsed.elements.length>=100};
    await supabaseAdmin.from("location_lookup_cache").upsert({cache_key:key,payload:value,expires_at:new Date(Date.now()+1800000).toISOString()});return {...value,unavailable:false};
  } catch {return {rows:[],checked_at:null,limited:false,unavailable:true};}
}