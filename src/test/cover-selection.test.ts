import { describe, expect, it } from "vitest";
import { selectCoverPool, allowedCoverLicense } from "@/lib/mekong/cover-selection";
describe("local smart cover", () => {
  const c = (id: string, tier: 1 | 2 | 3) => ({ id, tier });
  it("prefers local photos over country photos", () => expect(selectCoverPool([c("country", 3), c("a", 1), c("b", 1)]).map(p => p.id)).toEqual(["a", "b"]));
  it("widens to nearby regions only when local photos are insufficient", () => expect(selectCoverPool([c("a", 1), c("near", 2), c("country", 3)]).map(p => p.id)).toEqual(["a", "near"]));
  it("uses country photos only when nothing local or nearby exists", () => expect(selectCoverPool([c("country", 3)]).map(p => p.id)).toEqual(["country"]));
  it("accepts only free licenses", () => { expect(allowedCoverLicense("CC BY-SA 4.0")).toBe(true); expect(allowedCoverLicense("CC0")).toBe(true); expect(allowedCoverLicense("Public domain")).toBe(true); expect(allowedCoverLicense("CC BY-NC 4.0")).toBe(false); expect(allowedCoverLicense("All rights reserved")).toBe(false); });
});
