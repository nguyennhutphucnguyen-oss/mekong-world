import { describe, it, expect } from "vitest";
import { registrationPhotoLimit, reorderBusinessPhotos, cryptocurrencySchema, businessServiceLinksSchema } from "@/lib/mekong/business-registration";
import { connectPlaceSchema } from "@/lib/mekong/global-places";
import { simpleMomentSchema } from "@/lib/mekong/simple-moment";
describe("Approved business refinements", () => {
  it("limits initial registration to ten real photos", () => expect(registrationPhotoLimit(false)).toBe(10));
  it("allows approved-owner uploads beyond the initial ten", () => expect(registrationPhotoLimit(true)).toBe(100));
  it("moves a selected photo to cover without losing or duplicating photos", () => expect(reorderBusinessPhotos(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]));
  it("reorders images and rejects impossible moves", () => {
    expect(reorderBusinessPhotos(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
    expect(reorderBusinessPhotos(["a", "b"], 0, 8)).toEqual(["a", "b"]);
  });
  it("supports declared Pi acceptance without inventing a fiat Pi currency", () => {
    expect(cryptocurrencySchema.parse(["PI", "BTC"])).toEqual(["PI", "BTC"]);
    expect(cryptocurrencySchema.safeParse(["UNKNOWN"]).success).toBe(false);
  });
  it("accepts only secure credential-free service URLs", () => {
    expect(businessServiceLinksSchema.parse({ ordering: "https://example.org/store", transport: "" }).ordering).toBe("https://example.org/store");
    expect(businessServiceLinksSchema.safeParse({ ordering: "http://example.org", transport: "" }).success).toBe(false);
    expect(businessServiceLinksSchema.safeParse({ ordering: "https://name:password@example.org", transport: "" }).success).toBe(false);
  });
  it("keeps city and exact address required without requiring redundant province", () => {
    const values = {name:"Real business",category_id:"12000000-0000-4000-8000-000000000001",city:"Sa Dec",address:"Actual entrance address",description:"",is_business:true,latitude:10,longitude:105,rights_confirmed:true};
    expect(connectPlaceSchema.safeParse(values).success).toBe(true);
    expect(connectPlaceSchema.safeParse({...values,city:""}).success).toBe(false);
  });
});