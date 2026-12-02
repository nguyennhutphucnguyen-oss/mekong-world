import { deliveryLinksSchema, roomBookingSchema } from "./place-links";
import { cryptocurrencySchema, businessServiceLinksSchema } from "./business-registration";
import { z } from "zod";
import { COUNTRY_CODES } from "./countries";
import { FIAT_CODES } from "./currency-codes";
export const TASTE_FILTERS = ["all", "vegetarian", "beer"] as const;
export const countrySchema = z.string().refine(c=>COUNTRY_CODES.includes(c),"Choose an ISO country or territory");
const text=(n:number)=>z.string().trim().max(n);
export const globalPlaceFields={
 country_code:countrySchema.default("VN"),locality:text(100).default(""),currency_code:z.string().refine(c=>FIAT_CODES.includes(c)).default("VND"),
 vegetarian:z.boolean().default(false),serves_beer:z.boolean().default(false),business_status:z.enum(["unknown","operating","temporarily_closed","permanently_closed","seasonal"]).default("unknown"),
 season_months:z.array(z.number().int().min(1).max(12)).max(12).default([]),status_as_of:z.iso.date().nullable().default(null),
};
export const connectPlaceSchema=z.object({
 ...globalPlaceFields,id:z.uuid().nullable().default(null),revision:z.number().int().min(0).default(0),name:text(120).min(1),name_vi:text(120).default(""),category_id:z.uuid(),province:text(100).default(""),province_code:text(20).default(""),location_precision:z.enum(["house","street","ward","manual"]).nullable().default(null),locality_code:text(40).default(""),city:text(100).min(1),address:text(500).min(3),
 description:text(5000),description_vi:text(5000).default(""),translations:z.record(z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/),z.object({name:text(120),description:text(5000)})).default({}),
 delivery_links:deliveryLinksSchema.default([]),room_booking_url:roomBookingSchema,contact:text(500).default(""),opening_hours:text(1000).default(""),is_business:z.boolean(),latitude:z.number().min(-90).max(90).nullable(),longitude:z.number().min(-180).max(180).nullable(),coordinate_source:z.enum(["manual","consented_current","photo_metadata"]).default("manual"),
 cover_path:text(300).nullable().default(null),gallery_paths:z.array(text(300).min(1)).max(99).default([]),rights_confirmed:z.literal(true),payment_methods:z.array(z.string()).max(20).default([]),
 accepted_cryptocurrencies:cryptocurrencySchema,service_links:businessServiceLinksSchema,pin_confirmed:z.boolean().default(false),crypto_lawful:z.boolean().default(false),
}).refine(p=>(p.latitude===null)===(p.longitude===null),"Supply both coordinates");
export const exploreSearchSchema=z.object({q:text(120).optional(),category:text(30).optional(),country:countrySchema.optional(),region:text(100).optional(),city:text(100).optional(),locality:text(100).optional(),taste:z.enum(TASTE_FILTERS).optional(),sort:z.enum(["reliable","distance","recent"]).optional(),page:z.number().int().min(0).max(100000).optional(),latitude:z.number().min(-90).max(90).optional(),longitude:z.number().min(-180).max(180).optional(),radius:z.number().min(1).max(500).optional(),saved:z.boolean().optional()});
export const quickRatingSchema=z.object({place_id:z.uuid(),stars:z.number().int().min(1).max(5),visit_date:z.iso.date().optional()});
export function distanceKm(a:{latitude:number;longitude:number},b:{latitude:number;longitude:number}){
 const r=Math.PI/180,dlat=(b.latitude-a.latitude)*r,dlng=(b.longitude-a.longitude)*r;
 const h=Math.sin(dlat/2)**2+Math.cos(a.latitude*r)*Math.cos(b.latitude*r)*Math.sin(dlng/2)**2;
 return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)));
}
export function seasonalAvailable(months:number[],month:number){return months.length===0?null:months.includes(month);}
export function coordinateMeaning(source:string){return source==="consented_current"?"Current consented location — not historical capture proof":source==="photo_metadata"?"Photo metadata suggestion — unverified and editable":"Manually supplied place coordinates — unverified";}