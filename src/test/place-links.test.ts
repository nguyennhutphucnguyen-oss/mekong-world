import { describe, expect, it } from "vitest";
import { deliveryLinksSchema, roomBookingSchema, rideLink, phoneLink, storedDeliveryLinks, offersDelivery, offersRooms } from "@/lib/mekong/place-links";
describe("place service links", () => {
  it("accepts only official https delivery storefronts", () => {
    expect(deliveryLinksSchema.parse(["https://food.grab.com/vn/en/restaurant/x"])[0]?.provider).toBe("grabfood");
    expect(() => deliveryLinksSchema.parse(["https://grab.com.evil.io/x"])).toThrow();
    expect(() => deliveryLinksSchema.parse(["http://shopeefood.vn/x"])).toThrow();
  });
  it("drops stored links that no longer validate", () => {
    expect(storedDeliveryLinks([{ url: "https://evil.example" }, { url: "https://shopeefood.vn/a" }])).toHaveLength(1);
  });
  it("room booking requires https or empty", () => {
    expect(roomBookingSchema.parse("")).toBe("");
    expect(() => roomBookingSchema.parse("javascript:alert(1)")).toThrow();
  });
  it("Order Food and Book Room apply only to their categories", () => {
    expect(offersDelivery("coffee")).toBe(true); expect(offersDelivery("hotels")).toBe(false);
    expect(offersRooms("homestays")).toBe(true); expect(offersRooms("food")).toBe(false);
  });
  it("prefills Uber with GPS pickup and place destination, never others", () => {
    const d = { latitude: 10.03, longitude: 105.78, name: "Café", address: "Cần Thơ" };
    const uber = rideLink({ name: "Uber", source_url: "https://uber.com" }, d, { latitude: 10, longitude: 105 });
    expect(uber.prefilled).toBe(true); expect(uber.url).toContain("pickup%5Blatitude%5D=10"); expect(uber.url).toContain("dropoff%5Blatitude%5D=10.03");
    expect(rideLink({ name: "Xanh SM", source_url: "https://www.greensm.com/vn-en" }, d, null)).toEqual({ url: "https://www.greensm.com/vn-en", prefilled: false });
  });
  it("finds a dialable phone in contact text", () => {
    expect(phoneLink("Call +84 292 123 456 anytime")).toBe("tel:+84292123456"); expect(phoneLink("email only")).toBeNull();
  });
});
