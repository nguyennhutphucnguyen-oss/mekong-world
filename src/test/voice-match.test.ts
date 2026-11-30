import { describe, it, expect } from "vitest";
import { pickVoice } from "@/components/mekong/voice-match";
const v = (lang: string, name = lang) => ({ lang, name, localService: true });
describe("pickVoice", () => {
  it("matches traditional and simplified Chinese separately", () => {
    const voices = [v("zh-CN"), v("zh-TW")];
    expect(pickVoice(voices, "zh-Hant")?.lang).toBe("zh-TW");
    expect(pickVoice(voices, "zh-Hans")?.lang).toBe("zh-CN");
  });
  it("accepts legacy codes for Hebrew and Filipino", () => {
    expect(pickVoice([v("iw-IL")], "he")?.lang).toBe("iw-IL");
    expect(pickVoice([v("tl-PH")], "fil")?.lang).toBe("tl-PH");
  });
  it("returns null when no voice exists for the language", () => {
    expect(pickVoice([v("en-US")], "km")).toBeNull();
  });
});
