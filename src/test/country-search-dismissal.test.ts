import { describe, expect, it } from "vitest";
import { pageScrollDismisses } from "@/lib/mekong/country-search-dismissal";
describe("country search page-scroll dismissal", () => {
  it("ignores movement up to ten pixels", () => expect(pageScrollDismisses({ x: 0, y: 100 }, { x: 0, y: 110 })).toBe(false));
  it("closes after more than ten pixels", () => expect(pageScrollDismisses({ x: 0, y: 100 }, { x: 0, y: 111 })).toBe(true));
});