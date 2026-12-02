import { beforeEach, expect, it, vi } from "vitest";
import { recordRecent } from "@/lib/mekong/translation-history";
import { RECENT_KEY } from "@/lib/mekong/auto-translate";
beforeEach(() => { localStorage.clear(); });
it("preserves previous history when adding a newly completed translation", () => {
  const old = { source: "vi", target: "en", input: "Xin chào", output: "Hello", at: 1 };
  localStorage.setItem(RECENT_KEY, JSON.stringify([old]));
  recordRecent({ source: "en", target: "vi", input: "Thank you", output: "Cảm ơn", at: 2 });
  expect(JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]")).toEqual([expect.objectContaining({ at: 2 }), old]);
});
it("does not reset speaking or public-translation preferences while saving history", () => {
  localStorage.setItem("mekong-translate-tts", '{"auto":true,"rate":0.75}');
  localStorage.setItem("mekong-auto-translate", "true");
  recordRecent({ source: "en", target: "vi", input: "Hello", output: "Xin chào", at: 1 });
  expect(localStorage.getItem("mekong-translate-tts")).toBe('{"auto":true,"rate":0.75}');
  expect(localStorage.getItem("mekong-auto-translate")).toBe("true");
});