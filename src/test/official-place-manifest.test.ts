import { describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { loadRotationPhotos, parseOfficialPlaces, shuffledCovers, coverLabel, type GlobalCover } from "@/lib/mekong/global-covers";
const raw: unknown = JSON.parse(readFileSync("public/places/places.json", "utf8"));
const places = parseOfficialPlaces(raw);
const covers: GlobalCover[] = JSON.parse(readFileSync("public/covers/covers.json", "utf8"));
describe("official repository photos", () => {
  it("includes the owner's 933 listed photos across 207 countries", () => {
    expect(places).toHaveLength(933);
    expect(new Set(places.map(photo => photo.code)).size).toBe(207);
    for (const photo of places) expect(existsSync(`public${photo.file}`)).toBe(true);
  });
  it("combines both manifests without repeating any image before the full cycle", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: async () => url === "/places/places.json" ? raw : covers })));
    try {
      const photos = await loadRotationPhotos();
      const order = shuffledCovers(photos, "VN", () => 0.3);
      expect(order).toHaveLength(1182);
      expect(new Set(order.map(photo => photo.file)).size).toBe(1182);
      expect(order[0]?.code).toBe("VN");
      expect(order.filter(photo => photo.file.startsWith("/places/"))).toHaveLength(933);
    } finally { vi.unstubAllGlobals(); }
  });
  it("never adds unlisted files or external paths", () => {
    const first = places[0];
    if (!first) throw new Error("Missing first photo");
    expect(parseOfficialPlaces([{ ...first, file: "/places/../private.webp" }, { ...first, file: "https://example.com/photo.webp" }])).toEqual([]);
    expect(parseOfficialPlaces([first]).map(photo => photo.file)).toEqual([first.file]);
  });
  it("preserves each official place's own Vietnamese label rather than the country's fallback", () => {
    const first = places[0];
    if (!first) throw new Error("Missing first photo");
    expect(coverLabel({ ...first, code: "VN", landmark_vi: "Địa danh được ghi trong danh mục" }, "vi")).toBe("Địa danh được ghi trong danh mục");
  });
});