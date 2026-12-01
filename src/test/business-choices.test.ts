import { describe, it, expect } from "vitest";
import { missingDetails } from "@/lib/mekong/business-templates";
const menu = [1, 2, 3].map(i => ({ name: `M${i}`, price: 10 }));
const food = (style: unknown, price_range: unknown) => missingDetails("cafe", { style, price_range, menu }).map(i => i.key);
describe("business wizard choices", () => {
  it("accepts up to 3 cuisine tags with one custom tag", () => { expect(food(["garden", "tea", "other:Peru"], { band: "2" })).toEqual([]); });
  it("rejects more than 3 tags or unknown tags", () => { expect(food(["garden", "tea", "pastry", "view"], { band: "2" })).toContain("style"); expect(food(["nope"], { band: "2" })).toContain("style"); });
  it("requires a known price band and a sane π range", () => { expect(food(["vn"], { band: "9" })).toContain("price_range"); expect(food(["vn"], { band: "1", from: 5, to: 2 })).toContain("price_range"); expect(food(["vn"], { band: "1", from: 2, to: 5 })).toEqual([]); });
  it("keeps older free-text answers valid", () => { expect(food("Cà phê sân vườn", "50k–100k")).toEqual([]); });
});
