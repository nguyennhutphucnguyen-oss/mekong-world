import { describe, it, expect } from "vitest";
import { momentSchema, passportSummary, FEATURES } from "@/lib/mekong/validation";
const moment = {
  body: "A real visit to a local flower village.",
  business_name: "",
  food_name: "",
  address: "",
  rating: 1,
  price_vnd: 25000,
  visit_date: "2026-11-29",
  latitude: null,
  longitude: null,
  media_path: null,
  media_type: null,
  place_id: null,
  language: "en",
  evidence: true,
};
describe("Mekong contribution rules", () => {
  it("accepts ratings from 1 to 5 and rejects values outside that range", () => {
    expect(momentSchema.safeParse({ ...moment, rating: 1 }).success).toBe(true);
    expect(momentSchema.safeParse({ ...moment, rating: 5 }).success).toBe(true);
    expect(momentSchema.safeParse({ ...moment, rating: 0 }).success).toBe(false);
    expect(momentSchema.safeParse({ ...moment, rating: 6 }).success).toBe(false);
  });
  it("stores VND prices as non-negative whole amounts", () => {
    expect(momentSchema.parse(moment).price_vnd).toBe(25000);
    expect(momentSchema.safeParse({ ...moment, price_vnd: -1 }).success).toBe(false);
    expect(momentSchema.safeParse({ ...moment, price_vnd: 25.5 }).success).toBe(false);
  });
  it("requires an authentic first-hand contribution declaration", () => {
    expect(momentSchema.safeParse({ ...moment, evidence: false }).success).toBe(false);
  });
  it("keeps real payments disabled", () => expect(FEATURES.payments).toBe(false));
  it("keeps advertising disabled", () => expect(FEATURES.advertising).toBe(false));
  it("keeps commercial vouchers disabled", () => expect(FEATURES.vouchers).toBe(false));
  it("awards contribution points and unique destination stamps only for published posts", () => {
    expect(
      passportSummary([
        { status: "pending", place_id: "a", reward_eligible: true },
        { status: "published", place_id: "a", reward_eligible: true },
        { status: "published", place_id: "a", reward_eligible: true },
        { status: "hidden", place_id: "b", reward_eligible: true },
        { status: "published", place_id: "b", reward_eligible: false },
      ]),
    ).toEqual({ points: 20, stamps: 1 });
  });
});
