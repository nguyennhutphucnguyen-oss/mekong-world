import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { shuffledCovers, coverLabel, GLOBAL_COVER_INTERVAL, REDUCED_COVER_INTERVAL, GLOBAL_COVER_FADE, type GlobalCover } from "@/lib/mekong/global-covers";
const covers: GlobalCover[] = JSON.parse(readFileSync("public/covers/covers.json", "utf8"));
describe("global country covers", () => {
  it("starts with selected/GPS country", () => expect(shuffledCovers(covers, "vn")[0]?.code).toBe("VN"));
  it("shows all 249 countries without duplicates before wrapping", () => {
    const order = shuffledCovers(covers, "CZ", () => 0.3);
    expect(order).toHaveLength(249); expect(new Set(order.map(c => c.code)).size).toBe(249);
  });
  it("rotates every five seconds", () => expect(GLOBAL_COVER_INTERVAL).toBe(5000));
  it("uses eight seconds for reduced motion", () => expect(REDUCED_COVER_INTERVAL).toBe(8000));
  it("cross-fades for 600 ms", () => expect(GLOBAL_COVER_FADE).toBe(600));
  it("keeps every original local photo and attribution", () => {
    for (const cover of covers) {
      expect(existsSync(`public${cover.file}`)).toBe(true); expect(cover.source).toMatch(/^https?:\/\//);
      expect(typeof cover.author).toBe("string"); expect(cover.license.length).toBeGreaterThan(0);
    }
  });
  it("uses cached Vietnamese place translation when landmark is null", () => {
    const vn = covers.find(c => c.code === "VN"); if (!vn) throw new Error("VN missing");
    expect(coverLabel(vn, "vi")).toBe("Văn Miếu, Hà Nội"); expect(coverLabel(vn, "en")).toBe("Hanoi Temple of Literature");
  });
});