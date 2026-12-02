import { describe, expect, it } from "vitest";
import { clampPostAspect } from "@/lib/mekong/post-media-layout";
describe("compact post media", () => {
  it("clamps wide landscape photos to 1.91:1", () => expect(clampPostAspect(2400, 1000)).toBe(1.91));
  it("keeps square photos square", () => expect(clampPostAspect(1000, 1000)).toBe(1));
  it("caps tall portraits at 4:5", () => expect(clampPostAspect(600, 1600)).toBe(0.8));
});