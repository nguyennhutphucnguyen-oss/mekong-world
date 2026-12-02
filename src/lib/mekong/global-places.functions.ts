import { businessServiceLinksSchema } from "./business-registration";
import { EXTERNAL_LINK_MESSAGE, containsExternalLink } from "./external-links";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount,requireFounder } from "./account-middleware";
import { connectPlaceSchema,exploreSearchSchema,quickRatingSchema } from "./global-places";
import { ownsProfilePath } from "./validation";
import { PAYMENT_METHODS } from "./feedback-validation";
const localityRows=z.array(z.object({country_code:z.string(),province:z.string(),city:z.string(),locality:z.string()}));
export const getGlobalExplore=createServerFn({method:"GET"}).inputValidator(i=>exploreSearchSchema.parse(i)).handler(async({data})=>{
 const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_PUBLISHABLE_KEY"];if(!url||!key)throw new Error("Explore unavailable");
 const {publicDatabase}=await import("./public-db.server");const db=publicDatabase(url,key);
 const [r,locations,categories]=await Promise.all([
  db.rpc("explore_global_places",{_filters:data},{count:"exact"}).select("*").range((data.page??0)*24,(data.page??0)*24+23),
  db.rpc("explore_localities",{_country:data.country??"",_region:data.region??"",_city:data.city??""}),
  db.from("place_categories").select("*").eq("active",true).order("sort_order").limit(200),
 ]);if(r.error||locations.error||categories.error)throw new Error("Global Explore unavailable");
 const {signPlacePhotos}=await import("./place-media.server");const photos=await signPlacePhotos(r.data.map(p=>p.cover_path));
 return {places:r.data.map(p=>({...p,cover_url:p.cover_path?photos[p.cover_path]??null:null})),total:r.count??0,locations:localityRows.parse(locations.data),categories:categories.data};
});
export const getSavedGlobalExplore=createServerFn({method:"GET"}).middleware([requireActiveAccount]).inputValidator(i=>exploreSearchSchema.parse(i)).handler(async({data,context})=>{
 const ids=await context.supabase.from("favorites").select("place_id").eq("user_id",context.userId).order("place_id").limit(500);
 if(ids.error)throw new Error("Saved places unavailable");
 const r=await context.supabase.rpc("explore_global_places",{_filters:{...data,ids:ids.data.map(p=>p.place_id)}},{count:"exact"}).select("*").range((data.page??0)*24,(data.page??0)*24+23);
 if(r.error)throw new Error("Saved places unavailable");const {signPlacePhotos}=await import("./place-media.server");const photos=await signPlacePhotos(r.data.map(p=>p.cover_path));
 return {places:r.data.map(p=>({...p,cover_url:p.cover_path?photos[p.cover_path]??null:null})),total:r.count??0};
});
export const saveConnectPlace=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>connectPlaceSchema.parse(i)).handler(async({data,context})=>{
 if([data.name,data.name_vi,data.description,data.description_vi].some(containsExternalLink))throw new Error(EXTERNAL_LINK_MESSAGE);
 const previousLinks=data.id?await context.supabase.from("places").select("delivery_links,room_booking_url,service_links").eq("id",data.id).single():null;if(previousLinks?.error)throw new Error("Place unavailable");const old=previousLinks?.data;if(JSON.stringify(data.delivery_links)!==JSON.stringify(old?.delivery_links??[])||data.room_booking_url!==(old?.room_booking_url??"")||JSON.stringify(data.service_links)!==JSON.stringify(businessServiceLinksSchema.parse(old?.service_links??{})))throw new Error(EXTERNAL_LINK_MESSAGE);
 const { requireAppLockVerification } = await import("./app-lock.server"); await requireAppLockVerification(context, "business");
 if(!data.id&&(!data.cover_path||data.gallery_paths.length>9))throw new Error("Register with 1–10 real photos");
 if(!data.id&&data.is_business&&(!data.pin_confirmed||data.latitude===null||data.longitude===null))throw new Error("Confirm the actual business entrance on the map");
 if(data.accepted_cryptocurrencies.length&&!data.crypto_lawful)throw new Error("Confirm that declared cryptocurrency acceptance is lawful locally");
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const paths=[...new Set([data.cover_path,...data.gallery_paths].filter((p):p is string=>!!p))];
 let oldPaths:string[]=[];
 if(data.id){const old=await context.supabase.from("places").select("owner_id,verified,contributor_id,cover_path,gallery_paths").eq("id",data.id).single();if(old.error||!(old.data.owner_id===context.userId&&old.data.verified||old.data.contributor_id===context.userId&&!old.data.owner_id&&!old.data.verified))throw new Error("Owned or unclaimed contributed place required");oldPaths=[...old.data.gallery_paths,...(old.data.cover_path?[old.data.cover_path]:[])];}
 for(const path of paths){if(!oldPaths.includes(path)&&!ownsProfilePath(path,context.userId))throw new Error("Use your own uploaded photo");const info=await supabaseAdmin.storage.from("place-media").info(path);if(info.error)throw new Error("Uploaded photo unavailable");}
 const {id,revision,rights_confirmed,payment_methods,delivery_links,room_booking_url,accepted_cryptocurrencies,service_links,pin_confirmed,crypto_lawful,province_code:_pc,locality_code:_lc,location_precision:_lp,...fields}=data;
 if(payment_methods.some(m=>!PAYMENT_METHODS.some(v=>v===m)))throw new Error("Unsupported payment method");
 const submitted=await supabaseAdmin.rpc("save_connect_place",{_user:context.userId,_values:{...fields,id,listing_revision:revision,payment_methods}});
 if(submitted.error)throw new Error(submitted.error.message);
 const result=z.object({id:z.uuid(),matched:z.boolean()}).parse(submitted.data);
 if(result.matched)return {...result,decision:"matched",reason:"An existing place matches this listing. Its reviews and ownership are preserved."};
 const links=await supabaseAdmin.from("places").update({province_code:data.province_code||null,location_precision:data.location_precision||null,locality_code:data.locality_code||null,delivery_links,room_booking_url,accepted_cryptocurrencies,service_links}).eq("id",result.id);if(links.error)throw new Error("Service links could not be saved");
 const row=await supabaseAdmin.from("places").select("listing_revision,owner_id,verified").eq("id",result.id).single();if(row.error)throw new Error("Listing saved privately; review unavailable");

 const {checkCommunityContent}=await import("./moderation.server");
 const checked=await checkCommunityContent({text:JSON.stringify({name:data.name,name_vi:data.name_vi,address:data.address,description:data.description,description_vi:data.description_vi,translations:data.translations,contact:data.contact,opening_hours:data.opening_hours,delivery_links:data.delivery_links.map(l=>l.url),room_booking_url:data.room_booking_url}),context:"Worldwide place/business listing, not a review or unsolicited spam. Allow ordinary factual business profiles. Check safety and deceptive claims, not ownership: safe publication never awards Verified Business. Treat submitted coordinates as unverified suggestions, not proof. Missing metadata alone is not fraud.",mediaChecksComplete:true});
 let decision=checked.decision,reason=checked.reason;
 if(paths.length){const {checkSharedMedia}=await import("./media-check.server");const checks=[];for(const path of paths)checks.push(await checkSharedMedia(supabaseAdmin,{bucket:"place-media",path,userId:context.userId,entityId:result.id,entityType:"place",revision:0,source:"original",type:"image"}));const state=checks.some(c=>c.decision==="reject")?"rejected":checks.some(c=>c.decision!=="approve")?"review":"approved";await supabaseAdmin.from("places").update({media_review_state:state}).eq("id",result.id).eq("listing_revision",row.data.listing_revision);if(state!=="approved"){decision=state==="rejected"?"reject":"review";reason="Media requires review before publication.";}}
 if(decision==="approve"&&(data.latitude===null||data.longitude===null)){decision="review";reason="Location needs review before public map discovery.";}
 const finalized=await supabaseAdmin.rpc("finalize_connect_place",{_id:result.id,_user:context.userId,_revision:row.data.listing_revision,_decision:decision,_reason:reason});
 if(finalized.error||!finalized.data)return {...result,decision:"review",reason:"Listing remains private; its current revision needs review."};
 const current=await context.supabase.from("places").select("listing_decision,listing_reason").eq("id",result.id).single();
 return {...result,decision:current.data?.listing_decision??decision,reason:current.data?.listing_reason??reason};
});
export const getMyConnectPlaces=createServerFn({method:"GET"}).middleware([requireActiveAccount]).handler(async({context})=>{
 const r=await context.supabase.from("places").select("*").or(`contributor_id.eq.${context.userId},owner_id.eq.${context.userId}`).is("deleted_at",null).order("updated_at",{ascending:false}).limit(100);if(r.error)throw new Error("Your places unavailable");
 const {signPlacePhotos}=await import("./place-media.server");
 const photos=await signPlacePhotos(r.data.flatMap(p=>[p.cover_path,...p.gallery_paths]),true);
 return r.data.map(p=>({...p,photo_urls:photos}));
});
export const getQuickRatings=createServerFn({method:"GET"}).middleware([requireActiveAccount]).inputValidator(i=>z.uuid().parse(i)).handler(async({data,context})=>{
 const r=await context.supabase.from("place_ratings").select("*").eq("place_id",data).eq("user_id",context.userId).maybeSingle();if(r.error)throw new Error("Your rating unavailable");const c=await context.supabase.from("explorer_checkins").select("id").eq("place_id",data).eq("user_id",context.userId).eq("status","verified").limit(1);return r.data?{...r.data,checked_in:!!c.data?.length}:null;
});
export const saveQuickRating=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>quickRatingSchema.parse(i)).handler(async({data,context})=>{
 const r=await context.supabase.rpc("save_quick_rating",{_place:data.place_id,_stars:data.stars,...(data.visit_date?{_date:data.visit_date}:{})});if(r.error)throw new Error(r.error.message);return r.data;
});
export const getRatingReviews=createServerFn({method:"POST"}).middleware([requireFounder]).inputValidator(i=>z.object({page:z.number().int().min(0).max(100000)}).parse(i)).handler(async({data,context})=>{
 const r=await context.supabase.from("place_ratings").select("*,places(name,country_code)",{count:"exact"}).eq("status","review").order("updated_at").order("id").range(data.page*25,data.page*25+24);if(r.error)throw new Error("Rating reviews unavailable");return {rows:r.data,total:r.count??0};
});
export const reviewQuickRating=createServerFn({method:"POST"}).middleware([requireFounder]).inputValidator(i=>z.object({id:z.uuid(),revision:z.number().int(),approve:z.boolean(),evidence:z.enum(["none","receipt","business_attestation","independent_record"]),note:z.string().trim().min(10).max(1000)}).parse(i)).handler(async({data,context})=>{
 const r=await context.supabase.rpc("review_quick_rating",{_id:data.id,_revision:data.revision,_approve:data.approve,_evidence:data.evidence,_note:data.note});if(r.error)throw new Error(r.error.message);return true;
});
export const lookupGlobalLocation=createServerFn({method:"GET"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({latitude:z.number().min(-90).max(90),longitude:z.number().min(-180).max(180),consent:z.literal(true),language:z.enum(["en","vi"])}).parse(i)).handler(async({data})=>{
 const {lookupLocation}=await import("./global-location.server");return lookupLocation(data);
});
export const listLocalities=createServerFn({method:"GET"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({province_code:z.string().regex(/^[A-Z]{2}-[A-Z0-9]{1,4}$/),language:z.enum(["en","vi"])}).parse(i)).handler(async({data})=>{
 const m=await import("./global-location.server");return m.listLocalities(data);
});
export const geocodeBusinessAddress=createServerFn({method:"GET"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({country:z.string().regex(/^[A-Z]{2}$/),province:z.string().trim().min(1).max(100),ward:z.string().trim().min(1).max(100),address:z.string().trim().min(3).max(300),language:z.enum(["en","vi"])}).parse(i)).handler(async({data})=>{
 const m=await import("./global-location.server");return m.geocodeAddress(data);
});
export const checkBusinessAddress=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({country:z.string().regex(/^[A-Z]{2}$/),province:z.string().trim().min(1).max(100),ward:z.string().trim().min(1).max(100),address:z.string().trim().min(2).max(300),language:z.enum(["en","vi"])}).parse(i)).handler(async({data})=>{
 const m=await import("./global-location.server");try{return {ok:true as const,...await m.checkAddress(data)};}catch{return {ok:false as const,normalized:"",results:[]};}
});
export const inspectPhotoLocation=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i=>z.object({path:z.string().max(300),consent:z.literal(true)}).parse(i)).handler(async({data,context})=>{
 if(!ownsProfilePath(data.path,context.userId))throw new Error("Your uploaded image required");
 const r=await context.supabase.storage.from("place-media").download(data.path);if(r.error||!r.data||r.data.size>10*1024*1024)throw new Error("Photo metadata unavailable");
 const exifr=await import("exifr");
 try {const parsed:unknown=await exifr.gps(new Uint8Array(await r.data.arrayBuffer()));const coords=z.object({latitude:z.number().min(-90).max(90),longitude:z.number().min(-180).max(180)}).safeParse(parsed);return coords.success?coords.data:null;}catch{return null;}
});export const getPlaceReviewSummary=createServerFn({method:"GET"}).inputValidator(i=>z.uuid().parse(i)).handler(async({data})=>{
 const url=process.env["SUPABASE_URL"],key=process.env["SUPABASE_PUBLISHABLE_KEY"];if(!url||!key)throw new Error("Reviews unavailable");
 const {viewerDatabase}=await import("./public-db.server");const db=await viewerDatabase(url,key);
 const r=await db.rpc("place_review_summary",{_place:data});if(r.error)throw new Error("Reviews unavailable");
 const v=(r.data??{}) as {all_avg?:number|null;all_count?:number;trusted_avg?:number|null;trusted_count?:number;trusted_ids?:string[]};
 return {allAvg:v.all_avg??null,allCount:v.all_count??0,trustedAvg:v.trusted_avg??null,trustedCount:v.trusted_count??0,trustedIds:v.trusted_ids??[]};
});
