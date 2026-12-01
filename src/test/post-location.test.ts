import {describe,expect,it} from "vitest";
import {postLocation} from "@/lib/mekong/post-location";
const p={place_id:null,gallery_country:null,location_visibility:"public"};
describe("declared post check-in locations",()=>{
  it("never invents a check-in when no country is declared",()=>expect(postLocation(p,"vi")).toBeNull());
  it("keeps hidden check-ins hidden",()=>expect(postLocation({...p,gallery_country:"VN",location_visibility:"hidden"},"vi","Sa Đéc")).toBeNull());
  it("formats Sa Dec with a Vietnamese country name",()=>expect(postLocation({...p,gallery_country:"VN"},"vi","Sa Đéc")?.label).toBe("Sa Đéc, Việt Nam"));
  it("formats Paris in the viewer's language",()=>{expect(postLocation({...p,gallery_country:"FR"},"vi","Paris")?.label).toBe("Paris, Pháp");expect(postLocation({...p,gallery_country:"FR"},"en","Paris")?.label).toBe("Paris, France");});
  it("allows declared Japan regardless of device location",()=>expect(postLocation({...p,gallery_country:"JP"},"en","Tokyo")?.country).toBe("JP"));
  it("preserves country-only check-ins without guessing a place",()=>expect(postLocation({...p,gallery_country:"VN"},"en")?.label).toBe("Vietnam"));
  it("uses the linked published place's real country",()=>expect(postLocation({...p,place_id:"place",places:{id:"place",name:"Grand Place",name_vi:null,country_code:"BE",is_published:true,deleted_at:null}},"en")?.label).toBe("Grand Place, Belgium"));
});