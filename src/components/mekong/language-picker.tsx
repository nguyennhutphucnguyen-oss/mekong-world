import { LANGUAGES, languageSchema, type TranslationLanguage } from "@/lib/mekong/languages";
export function LanguagePicker({value,onChange,label}:{value:TranslationLanguage;onChange:(value:TranslationLanguage)=>void;label:string}) {
 return <select aria-label={label} className="field-select min-w-0" value={value} onChange={e=>{const parsed=languageSchema.safeParse(e.target.value);if(parsed.success)onChange(parsed.data);}}>{LANGUAGES.map(l=><option key={l.code} value={l.code}>{l.name}</option>)}</select>;
}
