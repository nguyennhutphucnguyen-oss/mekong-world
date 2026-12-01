import {describe,expect,it} from "vitest";
import {fillEmptyProfileCountry,profileCountryPatch} from "@/lib/mekong/profile-country";
import {gridLocationLabel,postLocation} from "@/lib/mekong/post-location";
describe("chosen profile country protection",()=>{
  it("never replaces VN with Egypt or UAE during automatic detection",()=>{expect(fillEmptyProfileCountry("VN","EG")).toBe("VN");expect(fillEmptyProfileCountry("VN","AE")).toBe("VN");});
  it("allows automatic detection only for an empty country",()=>expect(fillEmptyProfileCountry("","VN")).toBe("VN"));
  it("does not treat a language or locale as a country",()=>{expect(fillEmptyProfileCountry("","en-US")).toBeNull();expect(fillEmptyProfileCountry("","vi")).toBeNull();expect(fillEmptyProfileCountry("","ar")).toBeNull();});
  it("does not write stale Egypt on an unrelated profile save",()=>expect(profileCountryPatch("EG",false)).toEqual({}));
  it("persists an explicitly chosen country",()=>expect(profileCountryPatch("VN",true)).toEqual({country:"VN"}));
  it("uses the short Ninh Kieu grid label without country suffix",()=>{
    const location=postLocation({place_id:null,gallery_country:"VN",location_visibility:"public"},"vi","Phường Ninh Kiều, Thành phố Cần Thơ, Việt Nam");
    expect(location).not.toBeNull();if(!location)return;
    expect(gridLocationLabel(location)).toBe("Ninh Kiều, Cần Thơ");
  });
});