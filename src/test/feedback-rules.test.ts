import { describe,it,expect } from "vitest";
import { currencyTotals,feedbackSchema,reviewItemSchema,attachmentSchema,paymentSchema } from "@/lib/mekong/feedback-validation";
import { convertPrice,rateIsStale,fiatResponseSchema,piResponseSchema } from "@/lib/mekong/pricing";
const review={id:null,revision:0,is_draft:false,body:"An honest firsthand negative review.",business_name:"",food_name:"",address:"",rating:1,price_vnd:null,visit_date:"2026-11-29",latitude:null,longitude:null,media_path:null,media_type:null,place_id:null,language:"en",evidence:true,review_items:[],attachments:[{path:"owner/capture.jpg",type:"image",caption:"My capture"}],gps_consent:false,google_maps_url:"",suggested_place:""};
describe("Firsthand feedback rules",()=>{
 it("keeps totals separate per original currency",()=>expect(currencyTotals([{kind:"food",name:"Soup",amount:25000,currency:"VND"},{kind:"service",name:"Visit",amount:50000,currency:"VND"},{kind:"product",name:"Gift",amount:4.5,currency:"USD"}])).toEqual({VND:75000,USD:4.5}));
 it("accepts 1–5 stars and rejects ratings outside them",()=>{expect(feedbackSchema.safeParse(review).success).toBe(true);expect(feedbackSchema.safeParse({...review,rating:5}).success).toBe(true);expect(feedbackSchema.safeParse({...review,rating:6}).success).toBe(false);});
 it("requires original capture evidence before submitting",()=>{expect(feedbackSchema.safeParse({...review,attachments:[]}).success).toBe(false);expect(feedbackSchema.safeParse({...review,evidence:false}).success).toBe(false);});
 it("requires a visit date before submitting but permits private incomplete drafts",()=>{expect(feedbackSchema.safeParse({...review,visit_date:null}).success).toBe(false);expect(feedbackSchema.safeParse({...review,is_draft:true,visit_date:null,rating:null,attachments:[]}).success).toBe(true);});
 it("requires consent for a shared GPS pair",()=>{expect(feedbackSchema.safeParse({...review,latitude:10,longitude:105}).success).toBe(false);expect(feedbackSchema.safeParse({...review,latitude:10,longitude:105,gps_consent:true}).success).toBe(true);expect(feedbackSchema.safeParse({...review,latitude:10,gps_consent:true}).success).toBe(false);});
 it("accepts VND USD CAD EUR originals and rejects Pi as an original fiat price",()=>{for(const currency of ["VND","USD","CAD","EUR"])expect(reviewItemSchema.safeParse({kind:"food",name:"Soup",amount:10,currency}).success).toBe(true);expect(reviewItemSchema.safeParse({kind:"food",name:"Soup",amount:10,currency:"PI"}).success).toBe(false);});
 it("caps media at eight and permits unchecked videos for unpublished review",()=>{expect(feedbackSchema.safeParse({...review,attachments:Array.from({length:9},()=>review.attachments[0])}).success).toBe(false);expect(attachmentSchema.safeParse({path:"u/video.mp4",type:"video",caption:"Visit"}).success).toBe(true);});
 it("rejects non-Google or insecure directions URLs",()=>expect(feedbackSchema.safeParse({...review,google_maps_url:"https://evil.example/maps"}).success).toBe(false));
 it("supports the requested payment methods without enabling payment transactions",()=>expect(paymentSchema.parse({place_id:"123e4567-e89b-42d3-a456-426614174000",methods:["cash","bank_transfer","vietqr","visa","mastercard","jcb","unionpay","apple_pay","google_pay","momo"],note:""}).methods).toHaveLength(10));
});
describe("Real-rate conversion boundaries",()=>{
 it("converts via validated USD base quotes and preserves source amount",()=>{const amount=25000;expect(convertPrice(amount,"VND","CAD",{VND:25000,CAD:1.4},null)).toBe(1.4);expect(amount).toBe(25000);});
 it("calculates indicative Pi only from a real positive market quote",()=>{expect(convertPrice(25000,"VND","PI",{VND:25000},0.5)).toBe(2);expect(convertPrice(25000,"VND","PI",{VND:25000},null)).toBeNull();});
 it("never fabricates missing rates",()=>expect(convertPrice(10,"EUR","CAD",{},null)).toBeNull());
 it("rejects malformed provider values",()=>{expect(fiatResponseSchema.safeParse([{date:"2026-11-29",base:"USD",quote:"VND",rate:0}]).success).toBe(false);expect(piResponseSchema.safeParse({"pi-network":{usd:-1,last_updated_at:1}}).success).toBe(false);});
 it("marks Pi quotes older than five minutes stale",()=>expect(rateIsStale("2026-11-30T00:00:00Z","pi",Date.parse("2026-11-30T00:06:00Z"))).toBe(true));
});
