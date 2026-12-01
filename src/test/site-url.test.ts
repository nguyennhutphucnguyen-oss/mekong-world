import { describe, expect, it } from "vitest";
import { resolveSiteOrigin, PUBLISHED_ORIGIN } from "@/lib/mekong/site-url";
describe("public share origin", () => {
  it("uses the configured public site", () => expect(resolveSiteOrigin("https://mekong.world/", "https://id-preview--x.lovable.app")).toBe("https://mekong.world"));
  it("never shares the preview domain", () => expect(resolveSiteOrigin(undefined, "https://id-preview--x.lovable.app")).toBe(PUBLISHED_ORIGIN));
  it("falls back to the current public origin", () => expect(resolveSiteOrigin("", "https://mekong.world")).toBe("https://mekong.world"));
});
