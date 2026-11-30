export interface VoiceLike { lang: string; name: string; localService?: boolean; default?: boolean }
const ALIASES: Record<string, string[]> = {
  "zh-Hans": ["zh-cn", "zh-sg", "cmn-hans", "zh-hans"],
  "zh-Hant": ["zh-tw", "zh-hk", "zh-mo", "cmn-hant", "zh-hant", "yue"],
  fil: ["fil", "tl"], he: ["he", "iw"], id: ["id", "in"], ms: ["ms", "zsm"],
};
/** Picks the best installed voice for an app language code, or null when none fits. */
export function pickVoice<T extends VoiceLike>(voices: readonly T[], code: string): T | null {
  const prefixes = ALIASES[code] ?? [code.toLowerCase().split("-")[0]!];
  const norm = (l: string) => l.toLowerCase().replaceAll("_", "-");
  const candidates = voices.filter(v => prefixes.some(p => { const l = norm(v.lang); return l === p || l.startsWith(`${p}-`); }));
  if (!candidates.length) return null;
  const rank = (v: T) => prefixes.findIndex(p => norm(v.lang).startsWith(p)) * 4 + (v.localService ? 0 : 1) + (v.default ? 0 : 2);
  return [...candidates].sort((a, b) => rank(a) - rank(b))[0] ?? null;
}
const SPEECH_LANG: Record<string, string> = { vi: "vi-VN", en: "en-US", "zh-Hans": "zh-CN", "zh-Hant": "zh-TW", fil: "fil-PH", he: "he-IL", ja: "ja-JP", ko: "ko-KR", th: "th-TH", km: "km-KH", lo: "lo-LA", fr: "fr-FR", de: "de-DE", es: "es-ES", pt: "pt-PT", ru: "ru-RU", ar: "ar-SA", hi: "hi-IN", id: "id-ID", ms: "ms-MY" };
/** BCP 47 tag the device speech engine understands for an app language code. */
export function speechLang(code: string): string { return SPEECH_LANG[code] ?? code; }
