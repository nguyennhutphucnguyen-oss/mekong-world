import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { countrySchema } from "./global-places";
export const getHomeCovers=createServerFn({method:"GET"}).inputValidator(i=>z.object({country:countrySchema,city:z.string().max(100).default(""),locality:z.string().max(100).default("")}).parse(i)).handler(async({data})=>{
 const {publicDatabase}=await import("./public-db.server");
 const db=publicDatabase(process.env["SUPABASE_URL"]!,process.env["SUPABASE_PUBLISHABLE_KEY"]!);
 const r=await db.rpc("public_home_covers",{_country:data.country,_city:data.city,_locality:data.locality});if(r.error)throw new Error("Cover choices unavailable");
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 // Candidate projection is the authorization boundary; never sign caller-provided paths.
 const photos=r.data.filter(p=>p.kind==="photo"),places=r.data.filter(p=>p.kind==="place");
 const [photoUrls,placeUrls]=await Promise.all([photos.length?supabaseAdmin.storage.from("community-media").createSignedUrls(photos.map(p=>p.path),300):null,places.length?supabaseAdmin.storage.from("place-media").createSignedUrls(places.map(p=>p.path),300):null]);
 if(photoUrls?.error||placeUrls?.error)throw new Error("Cover photos unavailable");
 const urls=new Map([...(photoUrls?.data??[]),...(placeUrls?.data??[])].map(p=>[p.path,p.signedUrl]));
 return r.data.flatMap(p=>{const url=urls.get(p.path);return url?[{id:p.entity_id,kind:p.kind,label:p.label,author:p.author,url}]:[];});
});