import { describe, expect, it, vi } from "vitest";
import { translateChatOnDevice, type DeviceTranslationWindow } from "@/lib/mekong/device-chat-translation";
describe("on-device-only chat translation", () => {
  it("keeps original text without a server call when APIs are absent", async () => { const network = vi.spyOn(globalThis, "fetch"); expect(await translateChatOnDevice("unsupported", "Hello", "en", "vi")).toBeNull(); expect(network).not.toHaveBeenCalled(); network.mockRestore(); });
  it("uses the browser detector/translator and caches the result", async () => {
    const browser = window as DeviceTranslationWindow, translate = vi.fn(async () => "Xin chào");
    browser.LanguageDetector = { availability: async () => "available", create: async () => ({ detect: async () => [{ detectedLanguage: "en", confidence: 0.99 }] }) };
    browser.Translator = { availability: async () => "available", create: async () => ({ translate }) };
    expect(await translateChatOnDevice("native-cache", "Hello", "auto", "vi")).toBe("Xin chào"); expect(await translateChatOnDevice("native-cache", "Hello", "auto", "vi")).toBe("Xin chào"); expect(translate).toHaveBeenCalledOnce();
    delete browser.LanguageDetector; delete browser.Translator;
  });
});