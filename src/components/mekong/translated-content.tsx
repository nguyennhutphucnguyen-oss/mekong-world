import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { languageDirection } from "@/lib/mekong/languages";
import { EmojiText } from "./emoji-text";
import { useContentTranslation } from "./use-content-translation";
export function TranslatedContent({kind,id,original,source="auto"}:{kind:"post"|"comment"|"place"|"guide"|"alert";id:string;original:string;source?:string}) {
 const compactControls=kind==="comment";
 const uiCopy = useUiCopy();

 const {query:q,preferredLanguage,showOriginal,requested,label,text,toggle}=useContentTranslation({kind,id,original,source});
 return <div className={`translated-content${compactControls ? " compact-translation" : ""}`}><p dir={q.data&&!showOriginal?languageDirection(preferredLanguage):"auto"} lang={q.data&&!showOriginal?preferredLanguage:undefined} className="whitespace-pre-wrap break-words"><EmojiText text={text}/></p>{source!==preferredLanguage&&<div className="translation-controls mt-1 flex flex-wrap items-center gap-2 text-xs"><Button size={compactControls ? "icon" : "sm"} variant="ghost" className={compactControls ? "comment-translate-button" : "h-7 px-1 text-xs text-primary"} aria-label={label} title={label} disabled={q.isFetching} onClick={toggle}><Languages size={compactControls ? 18 : 13}/>{!compactControls && label}</Button>{!compactControls&&q.data&&!showOriginal&&<span className="translation-attribution text-muted-foreground">{uiCopy.u_a81d1b6ca9}{new Date(q.data.createdAt).toLocaleDateString(uiCopy.locale)}</span>}{requested&&q.isError&&<span role="status" className="translation-error text-muted-foreground">{q.error.message}</span>}</div>}</div>;
}
