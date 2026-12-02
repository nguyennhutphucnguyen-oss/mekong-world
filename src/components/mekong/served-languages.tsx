import { useState } from "react";
import { Check } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { LANGUAGE_CODES, type TranslationLanguage } from "@/lib/mekong/languages";
import { SERVED_COPY } from "@/lib/mekong/hours-copy";
import { COMMON_SERVED, VI_LANGUAGE_NAMES, nativeName, servedFlag } from "@/lib/mekong/served-languages";
import { CountryFlag } from "./country-flag";
const C = (en: boolean) => SERVED_COPY[en ? "en" : "vi"];
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
export function ServedLanguagesPicker({ value, onChange, en }: { value: TranslationLanguage[]; onChange: (v: TranslationLanguage[]) => void; en: boolean }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState("");
  const toggle = (c: TranslationLanguage) => onChange(value.includes(c) ? value.filter(x => x !== c) : [...value, c]);
  const Chip = ({ c }: { c: TranslationLanguage }) => <button type="button" aria-pressed={value.includes(c)} className={`lang-chip ${value.includes(c) ? "on" : ""}`} onClick={() => toggle(c)}>{value.includes(c) && <Check size={14} />}{nativeName(c)}</button>;
  const shown = [...COMMON_SERVED, ...value.filter(c => !COMMON_SERVED.includes(c))];
  const list = LANGUAGE_CODES.filter(c => !q || fold(`${nativeName(c)} ${VI_LANGUAGE_NAMES[c]} ${c}`).includes(fold(q)));
  return <div className="grid gap-2"><div className="flex flex-wrap gap-2">{shown.map(c => <Chip key={c} c={c} />)}<button type="button" className="lang-chip text-primary" onClick={() => setOpen(true)}>{C(en).add}</button></div>
    {!value.length && <p role="alert" className="text-sm text-destructive">{C(en).need}</p>}
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl"><SheetHeader><SheetTitle>{C(en).title}</SheetTitle></SheetHeader>
      <Input className="my-3" placeholder={C(en).search} value={q} onChange={e => setQ(e.target.value)} aria-label={C(en).search} />
      <ul className="divide-y divide-border">{list.map(c => <li key={c}><button type="button" aria-pressed={value.includes(c)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3 text-left" onClick={() => toggle(c)}><span className="min-w-0"><strong className="block truncate">{nativeName(c)}</strong><small className="text-muted-foreground">{VI_LANGUAGE_NAMES[c]}</small></span>{value.includes(c) && <Check className="text-primary" size={18} />}</button></li>)}</ul>
    </SheetContent></Sheet></div>;
}
export function ServedLanguagesLine({ codes, en }: { codes: TranslationLanguage[]; en: boolean }) {
  if (!codes.length) return null;
  return <p className="flex flex-wrap items-center gap-1.5 text-sm"><span className="text-muted-foreground">{C(en).serves}</span>{codes.map(c => <span key={c} className="lang-chip !py-0.5 !text-xs">{servedFlag[c] && <CountryFlag code={servedFlag[c]} size="sm" language={en ? "en" : "vi"}/>} {nativeName(c)}</span>)}</p>;
}
