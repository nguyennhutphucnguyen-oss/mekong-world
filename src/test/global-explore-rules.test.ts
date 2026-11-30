import { describe,it,expect } from "vitest";
import { TASTE_FILTERS,connectPlaceSchema,quickRatingSchema,seasonalAvailable,distanceKm,coordinateMeaning,countrySchema } from "@/lib/mekong/global-places";
import { COUNTRY_CODES } from "@/lib/mekong/countries";
import { FIAT_CODES } from "@/lib/mekong/currency-codes";
describe("Task 12A global place rules",()=>{
 it("has exactly All, Vegetarian and Serves beer filters",()=>expect(TASTE_FILTERS).toEqual(["all","vegetarian","beer"]));
 it("supports all 249 maintained ISO countries and territories",()=>{expect(COUNTRY_CODES).toHaveLength(249);expect(countrySchema.safeParse("CA").success).toBe(true);expect(countrySchema.safeParse("AQ").success).toBe(true);expect(countrySchema.safeParse("XX").success).toBe(false);});
 it("accepts quick 1 to 5 star ratings without written text",()=>{for(const stars of [1,2,3,4,5])expect(quickRatingSchema.safeParse({place_id:"12000000-0000-4000-8000-000000000001",stars,visit_date:"2026-11-01",firsthand:true}).success).toBe(true);expect(quickRatingSchema.safeParse({place_id:"12000000-0000-4000-8000-000000000001",stars:6,visit_date:"2026-11-01",firsthand:true}).success).toBe(false);});
 it("preserves original fiat choices including CAD and VND, never XPI",()=>{expect(FIAT_CODES.includes("CAD")).toBe(true);expect(FIAT_CODES.includes("VND")).toBe(true);expect(FIAT_CODES.includes("XPI")).toBe(false);});
 it("requires genuine place details and upload rights",()=>{const p={name:"Existing actual place",category_id:"12000000-0000-4000-8000-000000000001",country_code:"CA",province:"Ontario",city:"Toronto",address:"Verified address supplied by member",description:"Factual description",is_business:true,latitude:43.65,longitude:-79.38,rights_confirmed:true};expect(connectPlaceSchema.safeParse(p).success).toBe(true);expect(connectPlaceSchema.safeParse({...p,rights_confirmed:false}).success).toBe(false);});
 it("never mistakes current GPS for historical photo proof",()=>expect(coordinateMeaning("consented_current")).toContain("not historical capture proof"));
 it("treats photo metadata as unverified and editable",()=>expect(coordinateMeaning("photo_metadata")).toContain("unverified and editable"));
 it("calculates measured straight-line distances",()=>{expect(distanceKm({latitude:0,longitude:0},{latitude:0,longitude:1})).toBeCloseTo(111.195,2);expect(distanceKm({latitude:43,longitude:-79},{latitude:43,longitude:-79})).toBe(0);});
 it("supports seasonal months without inventing availability",()=>{expect(seasonalAvailable([11,12],11)).toBe(true);expect(seasonalAvailable([11,12],5)).toBe(false);expect(seasonalAvailable([],5)).toBe(null);});
});
