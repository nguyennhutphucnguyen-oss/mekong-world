import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { countrySchema } from "./global-places";
import { selectCoverPool, type CoverTier } from "./cover-selection";
export type HomeCover = { id: string; kind: "photo" | "place" | "landmark"; label: string; author: string; url: string; source: string; license: string; licenseUrl: string; tier: CoverTier };
export const getHomeCovers=createServerFn({method:"GET"}).inputValidator(i=>z.object({country:countrySchema,city:z.string().max(100).default(""),locality:z.string().max(100).default(""),latitude:z.number().min(-90).max(90).optional(),longitude:z.number().min(-180).max(180).optional()}).parse(i)).handler(async({data}):Promise<HomeCover[]>=>{
 const {viewerDatabase}=await import("./public-db.server");
 const db=await viewerDatabase(process.env["SUPABASE_URL"]!,process.env["SUPABASE_PUBLISHABLE_KEY"]!);
 const {localLandmarkCovers}=await import("./local-landmarks.server");
 const [r,landmarks]=await Promise.all([db.rpc("public_home_cover_candidates",{_country:data.country,_city:data.city,_locality:data.locality}),data.latitude!==undefined&&data.longitude!==undefined?localLandmarkCovers(data.latitude,data.longitude):Promise.resolve([])]);
 if(r.error)throw new Error("Cover choices unavailable");
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 // Candidate projection is the authorization boundary; never sign caller-provided paths.
 const photos=r.data.filter(p=>p.kind==="photo"),places=r.data.filter(p=>p.kind==="place");
 const [photoUrls,placeUrls]=await Promise.all([photos.length?supabaseAdmin.storage.from("community-media").createSignedUrls(photos.map(p=>p.path),300):null,places.length?supabaseAdmin.storage.from("place-media").createSignedUrls(places.map(p=>p.path),300):null]);
 if(photoUrls?.error||placeUrls?.error)throw new Error("Cover photos unavailable");
 const urls=new Map([...(photoUrls?.data??[]),...(placeUrls?.data??[])].map(p=>[p.path,p.signedUrl]));
 const internal:HomeCover[]=r.data.flatMap(p=>{const url=urls.get(p.path);return url?[{id:p.entity_id,kind:p.kind as "photo"|"place",label:p.label,author:p.author,url,source:"",license:"",licenseUrl:"",tier:(p.tier===1?1:3) as CoverTier}]:[];});
 // Local community photos first, then local landmarks; widen to nearby, then country, only when needed.
 return selectCoverPool([...internal.filter(c=>c.tier===1),...landmarks,...internal.filter(c=>c.tier!==1)]);
});
