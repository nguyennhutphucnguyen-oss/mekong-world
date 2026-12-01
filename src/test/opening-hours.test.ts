import { describe, it, expect } from "vitest";
import { dayProblem, openStatus, preset, formatTime } from "@/lib/mekong/opening-hours";
import { countryLanguage } from "@/lib/mekong/served-languages";
const at = (iso: string) => new Date(iso);
describe("opening hours", () => {
  it("validates shifts", () => {
    expect(dayProblem({ closed: false, all_day: false, shifts: [{ open: "08:00", close: "08:00" }] })).toBe("same");
    expect(dayProblem({ closed: false, all_day: false, shifts: [{ open: "06:00", close: "12:00" }, { open: "11:00", close: "22:00" }] })).toBe("overlap");
    expect(dayProblem({ closed: false, all_day: false, shifts: [{ open: "06:00", close: "11:00" }, { open: "16:00", close: "22:00" }] })).toBeNull();
  });
  it("computes open/closed in the business timezone, including after midnight", () => {
    const s = preset("week", "Asia/Ho_Chi_Minh");
    expect(openStatus(s, at("2026-12-01T05:00:00Z"))).toEqual({ open: true, closesAt: "22:00" }); // 12:00 VN
    expect(openStatus(s, at("2026-12-01T16:00:00Z"))).toMatchObject({ open: false, opensAt: "08:00", opensIn: 1 }); // 23:00 VN
    s.days.tue = { closed: false, all_day: false, shifts: [{ open: "22:00", close: "02:00" }] };
    expect(openStatus(s, at("2026-12-01T18:30:00Z"))).toEqual({ open: true, closesAt: "02:00" }); // Wed 01:30 VN
  });
  it("uses 24h in Vietnamese and 12h in English", () => { expect(formatTime("22:00", false)).toBe("22:00"); expect(formatTime("22:00", true)).toBe("10:00 PM"); });
  it("defaults served language to the business country", () => { expect(countryLanguage("VN")).toBe("vi"); expect(countryLanguage("KR")).toBe("ko"); expect(countryLanguage(null)).toBe("en"); });
});
