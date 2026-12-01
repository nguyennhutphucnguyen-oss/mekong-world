import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeftRight, Check, ChevronDown, Copy, Download, Maximize2, Mic, MicOff, Square, Trash2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { LanguagePicker } from "@/components/mekong/language-picker";
import { useMekong } from "@/components/mekong/context";
import { useTranslateVoice } from "@/components/mekong/translate-voice";
import { LANGUAGES, PHONE_REMINDERS, languageDirection, type TranslationLanguage } from "@/lib/mekong/languages";
import { VI_LANGUAGE_NAMES } from "@/lib/mekong/served-languages";
import { PHRASE_LANGUAGES, TRAVEL_PHRASES } from "@/lib/mekong/travel-phrases";
import { translateConversation } from "@/lib/mekong/translation.functions";
import { TRANSLATE_COPY } from "@/lib/mekong/translate-copy";
import { MAX_CHARS, RECENT_KEY, createAutoTranslator, pushRecent, swapState, type RecentItem } from "@/lib/mekong/auto-translate";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/translate")({ head: () => pageHead(UI_COPY.vi.u_93363df140, "Private two-way translation in thirty selectable languages, with available browser voice and offline phrases."), component: Translate });

type Lang = TranslationLanguage;
const nameOf = (c: string) => LANGUAGES.find(l => l.code === c)?.name ?? c;
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const TIP_KEY = "mekong-translate-tip-seen", TTS_KEY = "mekong-translate-tts";
type TtsPrefs = { auto: boolean; rate: number };
function readTts(): TtsPrefs { try { const v = JSON.parse(localStorage.getItem(TTS_KEY) ?? "{}") as Partial<TtsPrefs>; return { auto: v.auto === true, rate: v.rate === 0.75 ? 0.75 : 0.95 }; } catch { return { auto: false, rate: 0.95 }; } }

function LangSheet({ value, onChange, label, allowAuto, autoLabel, searchLabel }: { value: Lang | "auto"; onChange: (v: Lang | "auto") => void; label: string; allowAuto?: boolean; autoLabel: string; searchLabel: string }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState("");
  const list = LANGUAGES.filter(l => !q || fold(`${l.name} ${VI_LANGUAGE_NAMES[l.code]} ${l.code}`).includes(fold(q)));
  const pick = (v: Lang | "auto") => { onChange(v); setOpen(false); setQ(""); };
  return <><Button variant="outline" className="h-12 w-full min-w-0 justify-between" aria-label={label} onClick={() => setOpen(true)}><span className="truncate">{value === "auto" ? autoLabel : nameOf(value)}</span><ChevronDown size={16} className="shrink-0" /></Button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl"><SheetHeader><SheetTitle>{label}</SheetTitle></SheetHeader>
      <Input className="my-3 h-12" placeholder={searchLabel} aria-label={searchLabel} value={q} onChange={e => setQ(e.target.value)} />
      <ul className="divide-y divide-border">
        {allowAuto && !q && <li><button type="button" className="grid min-h-12 w-full grid-cols-[minmax(0,1fr)_auto] items-center text-left" onClick={() => pick("auto")}><strong>{autoLabel}</strong>{value === "auto" && <Check size={18} className="text-primary" />}</button></li>}
        {list.map(l => <li key={l.code}><button type="button" className="grid min-h-12 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-left" onClick={() => pick(l.code)}><span className="min-w-0"><strong className="block truncate" dir={l.dir}>{l.name}</strong><small className="text-muted-foreground">{VI_LANGUAGE_NAMES[l.code]}</small></span>{value === l.code && <Check size={18} className="text-primary" />}</button></li>)}
      </ul></SheetContent></Sheet></>;
}

function Translate() {
  const uiCopy = useUiCopy();
  const { language, preferredLanguage, setPreferredLanguage, autoTranslate, setAutoTranslate, user } = useMekong(), en = language === "en", c = TRANSLATE_COPY[en ? "en" : "vi"];
  const [tab, setTab] = useState<"text" | "talk">("text");
  const [source, setSource] = useState<Lang | "auto">("auto"), [target, setTarget] = useState<Lang>(preferredLanguage === "vi" ? "en" : preferredLanguage);
  const [input, setInput] = useState(""), [output, setOutput] = useState(""), [detected, setDetected] = useState<string | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [fullscreen, setFullscreen] = useState(false), [consent, setConsent] = useState(false), [voiceConsent, setVoiceConsent] = useState(false), [dialog, setDialog] = useState<"ai" | "voice" | null>(null);
  const [recent, setRecent] = useState<RecentItem[]>([]), [tipOpen, setTipOpen] = useState(false);
  const [tts, setTtsState] = useState<TtsPrefs>({ auto: false, rate: 0.95 }), ttsRef = useRef(tts); ttsRef.current = tts;
  const setTts = (p: Partial<TtsPrefs>) => setTtsState(prev => { const next = { ...prev, ...p }; try { localStorage.setItem(TTS_KEY, JSON.stringify(next)); } catch { /* ignore */ } return next; });
  const speakRef = useRef<(text: string, lang: string, id: string) => void>(() => {});
  const fn = useServerFn(translateConversation);
  const state = useRef({ source, target, input }); state.current = { source, target, input };
  const engine = useMemo(() => createAutoTranslator((text, s, t, signal) => fn({ data: { text, source: s as Lang | "auto", target: t as Lang, consent: true }, signal }), {
    result: (r, text) => { setOutput(r.text); if (ttsRef.current.auto && r.text) speakRef.current(r.text, state.current.target, "output"); setError(""); if (state.current.source === "auto") setDetected(r.detected || null);
      setRecent(list => { const next = pushRecent(list, { source: r.detected || state.current.source, target: state.current.target, input: text, output: r.text, at: Date.now() }); try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage full */ } return next; }); },
    busy: setBusy, error: m => setError(/limit|quota|429/i.test(m) ? c.limit : m),
  }), [fn]); // eslint-disable-line react-hooks/exhaustive-deps
  const voice = useTranslateVoice((text) => { setInput(text.slice(0, MAX_CHARS)); if (consent) engine.schedule(text, state.current.source, state.current.target); });
  useEffect(() => { setTtsState(readTts()); try { setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as RecentItem[]); if (!localStorage.getItem(TIP_KEY)) { setTipOpen(true); localStorage.setItem(TIP_KEY, "1"); } } catch { /* private mode */ } }, []);
  useEffect(() => () => engine.cancel(), [engine]);
  useEffect(() => { engine.cancel(); engine.clearCache(); setInput(""); setOutput(""); setConsent(false); setVoiceConsent(false); voice.stop(); }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function run(text: string, s = source, t = target, immediate = false) {
    if (!user) return; if (text.trim().length < 2) { engine.cancel(); setOutput(""); return; }
    if (!consent) { setDialog("ai"); return; }
    if (immediate) void engine.now(text, s, t); else engine.schedule(text, s, t);
  }
  function changeSource(v: Lang | "auto") { setSource(v); setDetected(null); run(input, v, target, true); }
  function changeTarget(v: Lang | "auto") { if (v === "auto") return; setTarget(v); run(input, source, v, true); }
  function swap() { const s = swapState({ source, target, input, output, detected }); if (!s) return; engine.cancel(); setSource(s.source as Lang); setTarget(s.target as Lang); setInput(s.input); setOutput(s.output); setDetected(null); run(s.input, s.source as Lang, s.target as Lang, true); }
  function clear() { engine.cancel(); setInput(""); setOutput(""); setError(""); setDetected(null); voice.stop(); }
  function mic() { if (voice.listening) { voice.stop(); return; } if (!voiceConsent) { setDialog("voice"); return; } voice.start(source === "auto" ? (detected ?? preferredLanguage) : source); }
  async function copy(text: string) { try { await navigator.clipboard.writeText(text); toast.success(c.copied); } catch { toast.error(c.copyFail); } }
  function downloadPhrasebook() { const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"); const content = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mekong offline travel phrases</title><body><h1>MEKONG WORLD · Travel phrases</h1>${TRAVEL_PHRASES.map(p => `<section><h2>${escape(p.text.en)}</h2>${PHRASE_LANGUAGES.map(l => `<p lang="${l}" dir="${languageDirection(l)}"><b>${l.toUpperCase()}</b> ${escape(p.text[l])}</p>`).join("")}</section>`).join("")}<p>Authored common phrases, not certified interpretation. For emergencies, contact local official services.</p></body></html>`; const url = URL.createObjectURL(new Blob([content], { type: "text/html;charset=utf-8" })); const a = document.createElement("a"); a.href = url; a.download = "mekong-offline-phrases.html"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }

  const sourceLang = source === "auto" ? detected : source;
  const say = (text: string, lang: string | null, id: string) => { if (!text) return; if (voice.speaking === id) { voice.stop(); return; } if (!lang || !voice.hasVoice(lang)) { toast(c.noVoice); return; } voice.speak(text, lang, id, ttsRef.current.rate); };
  speakRef.current = (text, lang, id) => { if (voice.hasVoice(lang)) voice.speak(text, lang, id, ttsRef.current.rate); };
  const Speak = ({ text, lang, id, big }: { text: string; lang: string | null; id: string; big?: boolean }) => { const on = voice.speaking === id; return <Button type="button" variant={big ? "secondary" : "ghost"} size={big ? "lg" : "sm"} className={`translate-speak${on ? " is-speaking" : ""}${big ? " h-16 rounded-full px-8 text-lg" : " h-9 gap-1 px-2"}`} aria-label={on ? c.stop : c.speak} aria-pressed={on} disabled={!text} onClick={e => { e.stopPropagation(); say(text, lang, id); }}>{on ? <Square /> : <Volume2 />}<span>{on ? c.stop : c.listen}</span></Button>; };
  return <div className="page-width translate-page fade-in">
    <header className="translate-head"><h1>{c.title}</h1><div className="translate-tabs" role="tablist">{(["text", "talk"] as const).map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => { voice.stop(); setTab(t); }}>{t === "text" ? c.text : c.talk}</button>)}</div></header>
    <div className="translate-languages"><div className="min-w-0"><LangSheet value={source} onChange={changeSource} label={c.from} allowAuto autoLabel={c.auto} searchLabel={c.search} /></div>
      <Button variant="ghost" size="icon" className="h-12 w-12" aria-label={c.swap} title={c.swap} disabled={source === "auto" && !detected} onClick={swap}><ArrowLeftRight /></Button>
      <div className="min-w-0"><LangSheet value={target} onChange={changeTarget} label={c.to} autoLabel={c.auto} searchLabel={c.search} /></div></div>
    {tab === "text" ? <>
      <section className="translate-box" aria-label={c.from}>
        <div className="translate-box-head"><span className="text-sm text-muted-foreground">{source === "auto" ? (detected ? c.detected.replace("{0}", nameOf(detected)) : c.auto) : nameOf(source)}</span>
          <div className="flex"><Speak text={input} lang={sourceLang} id="input" /><Button variant="ghost" size="icon" aria-label={c.clear} disabled={!input && !output} onClick={clear}><Trash2 /></Button></div></div>
        <Textarea aria-label={c.placeholder} dir={source === "auto" ? "auto" : languageDirection(source)} className="translate-area" maxLength={MAX_CHARS} value={input} placeholder={c.placeholder}
          onChange={e => { setInput(e.target.value); if (voice.speaking) voice.stop(); run(e.target.value); }}
          onPaste={e => { const t = e.currentTarget, pasted = e.clipboardData.getData("text"); const next = (t.value.slice(0, t.selectionStart) + pasted + t.value.slice(t.selectionEnd)).slice(0, MAX_CHARS); e.preventDefault(); setInput(next); run(next, source, target, true); }}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); run(input, source, target, true); } }} />
        <div className="translate-box-foot">{voice.recognitionAvailable ? <Button variant="outline" size="icon" className="h-11 w-11" aria-label={voice.listening ? c.micOff : c.mic} aria-pressed={voice.listening} onClick={mic}>{voice.listening ? <MicOff /> : <Mic />}</Button> : <small className="text-muted-foreground">{c.noMic}</small>}
          <span className="text-xs tabular-nums text-muted-foreground" aria-live="polite">{voice.listening ? c.listening : `${input.length}/${MAX_CHARS}`}</span></div>
      </section>
      <section className={`translate-box translate-out${busy ? " is-busy" : ""}`} aria-label={c.to} aria-busy={busy}>
        <div className="translate-box-head"><span className="text-sm text-muted-foreground">{nameOf(target)}{output ? " · AI" : ""}{busy ? ` · ${c.translating}` : ""}</span>
          <div className="flex"><Speak text={output} lang={target} id="output" /><Button variant="ghost" size="icon" aria-label={c.copy} disabled={!output} onClick={() => void copy(output)}><Copy /></Button><Button variant="ghost" size="icon" aria-label={c.expand} disabled={!output} onClick={() => setFullscreen(true)}><Maximize2 /></Button></div></div>
        <p className="translate-area translate-result-text" dir={languageDirection(target)} lang={target} aria-live="polite">{output || <span className="text-muted-foreground">{busy ? c.translating : "—"}</span>}</p>
      </section>
      {(error || voice.error) && <p role="alert" className="mt-3 text-sm text-destructive">{error || voice.error}</p>}
      {!user && <p className="mt-4 text-sm"><Link className="text-primary underline" to="/auth">{c.signIn}</Link></p>}
      <details className="translate-fold mt-4"><summary>{c.recent}{recent.length ? ` (${recent.length})` : ""}</summary>
        {recent.length ? <><ul className="divide-y divide-border">{recent.map(r => <li key={r.at}><button type="button" className="w-full py-2 text-left" onClick={() => { setSource(r.source === "auto" ? "auto" : r.source as Lang); setTarget(r.target as Lang); setInput(r.input); setOutput(r.output); }}><small className="text-muted-foreground">{nameOf(r.source)} → {nameOf(r.target)}</small><span className="block truncate">{r.input}</span><span className="block truncate text-primary">{r.output}</span></button></li>)}</ul>
          <Button variant="ghost" onClick={() => { setRecent([]); try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ } }}>{c.clearRecent}</Button></> : <p className="text-sm text-muted-foreground">{c.noRecent}</p>}</details>
    </> : <Conversation me={source === "auto" ? preferredLanguage : source} them={target} consent={consent} needConsent={() => setDialog("ai")} voiceConsent={voiceConsent} needVoice={() => setDialog("voice")} rate={tts.rate} />}
    <details className="translate-fold mt-3" open={tipOpen} onToggle={e => setTipOpen(e.currentTarget.open)}><summary>{c.tip}</summary><p className="text-sm" dir={languageDirection(preferredLanguage)}>{PHONE_REMINDERS[preferredLanguage] ?? PHONE_REMINDERS.en}</p></details>
    <details className="translate-fold mt-3"><summary>{c.more}</summary><div className="grid gap-4 pt-3"><LanguagePicker label={uiCopy.u_400dbcc366} value={preferredLanguage} onChange={setPreferredLanguage} /><label className="flex items-center gap-3"><Switch checked={autoTranslate} onCheckedChange={setAutoTranslate} />{en ? uiCopy.u_1f902a4722 : uiCopy.u_1f902a4722}</label><label className="flex items-center gap-3"><Switch checked={tts.auto} onCheckedChange={v => setTts({ auto: v })} />{c.autoRead}</label><div className="grid gap-2"><span className="text-sm">{c.speed}</span><div className="flex gap-2">{([[0.75, c.slow], [0.95, c.normal]] as const).map(([v, l]) => <Button key={v} type="button" variant={tts.rate === v ? "default" : "outline"} aria-pressed={tts.rate === v} onClick={() => setTts({ rate: v })}>{l}</Button>)}</div></div><Button variant="outline" onClick={downloadPhrasebook}><Download />{en ? uiCopy.u_59d18413c2 : uiCopy.u_59d18413c2}</Button><p className="text-xs text-muted-foreground">{en ? uiCopy.u_a9b9ee1d96 : uiCopy.u_a9b9ee1d96}</p></div></details>
    {fullscreen && <div className="translate-show" role="dialog" aria-label={c.expand} dir={languageDirection(target)} lang={target} onClick={() => setFullscreen(false)}><span>{output}</span><Speak text={output} lang={target} id="output" big /><small>{c.tapClose}</small></div>}
    <Dialog open={!!dialog} onOpenChange={o => { if (!o) setDialog(null); }}><DialogContent><DialogHeader><DialogTitle>{dialog === "voice" ? c.micTitle : c.consentTitle}</DialogTitle><DialogDescription>{dialog === "voice" ? c.micBody : c.consentBody}</DialogDescription></DialogHeader>
      <Button className="h-12" onClick={() => { const k = dialog; setDialog(null); if (k === "ai") { setConsent(true); if (input.trim().length >= 2) void engine.now(input, source, target); } else { setVoiceConsent(true); if (tab === "text") voice.start(source === "auto" ? (detected ?? preferredLanguage) : source); } }}>{c.accept}</Button></DialogContent></Dialog>
  </div>;
}

type Bubble = { who: "me" | "them"; text: string; translated: string; id: number };
function Conversation({ me, them, consent, needConsent, voiceConsent, needVoice, rate }: { me: Lang; them: Lang; consent: boolean; needConsent: () => void; voiceConsent: boolean; needVoice: () => void; rate: number }) {
  const { language } = useMekong(), c = TRANSLATE_COPY[language === "en" ? "en" : "vi"], fn = useServerFn(translateConversation);
  const [bubbles, setBubbles] = useState<Bubble[]>([]), [who, setWho] = useState<"me" | "them" | null>(null), [live, setLive] = useState(""), [autoSpeak, setAutoSpeak] = useState(true);
  const whoRef = useRef(who); whoRef.current = who;
  const voice = useTranslateVoice((text, final) => { setLive(text); if (!final || !whoRef.current) return; const w = whoRef.current, from = w === "me" ? me : them, to = w === "me" ? them : me, id = Date.now(); setLive(""); setWho(null);
    setBubbles(b => [...b, { who: w, text, translated: "", id }]);
    void fn({ data: { text, source: from, target: to, consent: true } }).then(r => { setBubbles(b => b.map(x => x.id === id ? { ...x, translated: r.text } : x)); if (autoSpeak && voice.hasVoice(to)) voice.speak(r.text, to, `b${id}`, rate); }).catch(() => setBubbles(b => b.map(x => x.id === id ? { ...x, translated: "⚠" } : x))); });
  const start = (w: "me" | "them") => { if (!consent) return needConsent(); if (!voiceConsent) return needVoice(); if (who === w) { voice.stop(); setWho(null); return; } setWho(w); setLive(""); voice.start(w === "me" ? me : them); };
  useEffect(() => { if (!voice.listening && who) { const t = setTimeout(() => setWho(null), 300); return () => clearTimeout(t); } return undefined; }, [voice.listening, who]);
  if (!voice.recognitionAvailable) return <p className="mt-6 text-sm text-muted-foreground" role="status">{c.noMic}</p>;
  return <section className="mt-4 grid gap-4"><p className="text-sm text-muted-foreground">{c.talkHint}</p>
    <ul className="grid gap-3" aria-live="polite">{bubbles.map(b => <li key={b.id} className={`talk-bubble ${b.who}`}><small>{b.who === "me" ? c.me : c.them}</small><p>{b.text}</p><p className="font-semibold" dir={languageDirection(b.who === "me" ? them : me)}>{b.translated || c.translating}</p></li>)}
      {who && <li className={`talk-bubble ${who} opacity-70`}><small>{c.listening}</small><p>{live || c.sayPh}</p></li>}</ul>
    <label className="flex items-center gap-3 text-sm"><Switch checked={autoSpeak} onCheckedChange={setAutoSpeak} />{c.autoSpeak}</label>
    <div className="grid grid-cols-2 gap-3">{(["me", "them"] as const).map(w => <button key={w} type="button" aria-pressed={who === w} className={`talk-mic ${who === w ? "on" : ""}`} onClick={() => start(w)}>{who === w ? <MicOff size={32} /> : <Mic size={32} />}<strong>{w === "me" ? c.me : c.them}</strong><small>{nameOf(w === "me" ? me : them)}</small></button>)}</div>
  </section>;
}
