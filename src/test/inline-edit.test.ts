import {describe,it,expect} from "vitest";
import {editCaptionLimit,reorderEditMedia,inlineEditSchema} from "@/lib/mekong/inline-edit";
describe("in-place edit rules",()=>{
 it("retains per-channel caption limits",()=>{expect(editCaptionLimit({is_gallery:true,is_simple_moment:false,is_flow:false})).toBe(300);expect(editCaptionLimit({is_gallery:false,is_simple_moment:false,is_flow:true})).toBe(1000);expect(editCaptionLimit({is_gallery:false,is_simple_moment:false,is_flow:false})).toBe(3000);});
 it("reorders existing media without changing paths",()=>expect(reorderEditMedia(["a","b","c"],0,2)).toEqual(["b","c","a"]));
 it("requires original id/revision and rejects links",()=>{const value={id:"5196f550-cbaf-4d32-8b1f-7346e4a6d5f1",revision:4,body:"Hello",feeling:"",audience:"public",country:null,locality:"",place_id:null,visibility:"hidden",poll:null,media:[]};expect(inlineEditSchema.safeParse(value).success).toBe(true);expect(inlineEditSchema.safeParse({...value,id:null}).success).toBe(false);expect(inlineEditSchema.safeParse({...value,body:"example.com"}).success).toBe(false);});
});