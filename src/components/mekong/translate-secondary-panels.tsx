import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { LanguagePicker } from "./language-picker";
import { useMekong } from "./context";
import { useUiCopy } from "./use-ui-copy";
import { LANGUAGES, languageDirection, type TranslationLanguage } from "@/lib/mekong/languages";
import { PHRASE_LANGUAGES, TRAVEL_PHRASES } from "@/lib/mekong/travel-phrases";
import { TRANSLATE_COPY } from "@/lib/mekong/translate-copy";
import { RECENT_KEY, type RecentItem } from "@/lib/mekong/auto-translate";

// Retained, intentionally not imported/mounted by Translate at the owner's request.
export function TranslateOptions({ tts, setTts }: { tts: { auto: boolean; rate: number }; setTts: (p: Partial<typeof tts>) => void }) {
  const { language, preferredLanguage, setPreferredLanguage, autoTranslate, setAutoTranslate } = useMekong();
  const uiCopy = useUiCopy(), c = TRANSLATE_COPY[language === "en" ? "en" : "vi"];
  function downloadPhrasebook() {
    const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    const content = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mekong offline travel phrases</title><body><h1>MEKONG WORLD · Travel phrases</h1>${TRAVEL_PHRASES.map(p => `<section><h2>${escape(p.text.en)}</h2>${PHRASE_LANGUAGES.map(l => `<p lang="${l}" dir="${languageDirection(l)}"><b>${l.toUpperCase()}</b> ${escape(p.text[l])}</p>`).join("")}</section>`).join("")}<p>Authored common phrases, not certified interpretation. For emergencies, contact local official services.</p></body></html>`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/html;charset=utf-8" })), a = document.createElement("a");
    a.href = url; a.download = "mekong-offline-phrases.html"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <details className="translate-fold mt-3"><summary>{c.more}</summary><div className="grid gap-4 pt-3">
    <LanguagePicker label={uiCopy.u_400dbcc366} value={preferredLanguage} onChange={setPreferredLanguage} />
    <label className="flex items-center gap-3"><Switch checked={autoTranslate} onCheckedChange={setAutoTranslate} />{uiCopy.u_1f902a4722}</label>
    <label className="flex items-center gap-3"><Switch checked={tts.auto} onCheckedChange={v => setTts({ auto: v })} />{c.autoRead}</label>
    <div className="grid gap-2"><span className="text-sm">{c.speed}</span><div className="flex gap-2">{([[0.75, c.slow], [0.95, c.normal]] as const).map(([v, l]) => <Button key={v} type="button" variant={tts.rate === v ? "default" : "outline"} aria-pressed={tts.rate === v} onClick={() => setTts({ rate: v })}>{l}</Button>)}</div></div>
    <Button variant="outline" onClick={downloadPhrasebook}><Download />{uiCopy.u_59d18413c2}</Button><p className="text-xs text-muted-foreground">{uiCopy.u_a9b9ee1d96}</p>
  </div></details>;
}
export function RecentTranslations({ recent, setRecent, select }: { recent: RecentItem[]; setRecent: (v: RecentItem[]) => void; select: (v: RecentItem) => void }) {
  const { language } = useMekong(), c = TRANSLATE_COPY[language === "en" ? "en" : "vi"];
  const nameOf = (code: string) => LANGUAGES.find(l => l.code === code as TranslationLanguage)?.name ?? code;
  return <details className="translate-fold mt-4"><summary>{c.recent}{recent.length ? ` (${recent.length})` : ""}</summary>
    {recent.length ? <><ul className="divide-y divide-border">{recent.map(r => <li key={r.at}><Button variant="ghost" className="w-full h-auto py-2 text-left justify-start" onClick={() => select(r)}><span className="min-w-0"><small className="text-muted-foreground">{nameOf(r.source)} → {nameOf(r.target)}</small><span className="block truncate">{r.input}</span><span className="block truncate text-primary">{r.output}</span></span></Button></li>)}</ul><Button variant="ghost" onClick={() => { setRecent([]); try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ } }}>{c.clearRecent}</Button></> : <p className="text-sm text-muted-foreground">{c.noRecent}</p>}
  </details>;
}