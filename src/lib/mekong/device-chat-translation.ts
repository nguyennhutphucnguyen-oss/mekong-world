type Availability = "available" | "downloadable" | "downloading" | "unavailable";
type TranslatorInstance = { translate: (text: string) => Promise<string> };
type DetectorInstance = { detect: (text: string) => Promise<{ detectedLanguage: string; confidence: number }[]> };
export type DeviceTranslationWindow = Window & {
  Translator?: { availability: (options: { sourceLanguage: string; targetLanguage: string }) => Promise<Availability>; create: (options: { sourceLanguage: string; targetLanguage: string }) => Promise<TranslatorInstance> };
  LanguageDetector?: { availability: () => Promise<Availability>; create: () => Promise<DetectorInstance> };
};
const translations = new Map<string, Promise<string | null>>();
const translators = new Map<string, Promise<TranslatorInstance>>();
let detector: Promise<DetectorInstance> | null = null;
/** Browser-only entry, called after visibility or a user action. No network/server translation fallback exists. */
export function translateChatOnDevice(id: string, text: string, source: string, target: string): Promise<string | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const browser = window as DeviceTranslationWindow, factory = browser.Translator;
  if (!factory) return Promise.resolve(null);
  const key = JSON.stringify([id, text, target]);
  const cached = translations.get(key); if (cached) return cached;
  const work = (async () => {
    try {
      let from = source;
      if (browser.LanguageDetector && await browser.LanguageDetector.availability() !== "unavailable") {
        detector ??= browser.LanguageDetector.create();
        const result = await (await detector).detect(text);
        const best = result[0]; if (best && best.confidence >= 0.5) from = best.detectedLanguage;
      }
      if (!from || from === "auto" || from === "und") return null;
      if (from === target) return text;
      const options = { sourceLanguage: from, targetLanguage: target };
      if (await factory.availability(options) === "unavailable") return null;
      const pair = JSON.stringify(options); let translator = translators.get(pair);
      if (!translator) { translator = factory.create(options); translators.set(pair, translator); }
      return await (await translator).translate(text);
    } catch { translations.delete(key); return null; }
  })();
  translations.set(key, work); if (translations.size > 500) { const oldest = translations.keys().next().value; if (oldest) translations.delete(oldest); }
  return work;
}