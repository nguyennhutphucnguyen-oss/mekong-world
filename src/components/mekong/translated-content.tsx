import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCachedContentTranslation, translatePublicContent } from "@/lib/mekong/translation.functions";
import { languageDirection, navigationWords } from "@/lib/mekong/languages";
import { useMekong } from "./context";
import { EmojiText } from "./emoji-text";
export function TranslatedContent({kind,id,original,source="auto",auto=false,compactControls=false}:{kind:"post"|"comment"|"place"|"guide"|"alert";id:string;original:string;source?:string;auto?:boolean;compactControls?:boolean}) {
 const uiCopy = useUiCopy();

 const {preferredLanguage,autoTranslate,user}=useMekong();const words=navigationWords(preferredLanguage);
 const [requested,setRequested]=useState(false),[showOriginal,setShowOriginal]=useState(false);
 const cache=useServerFn(getCachedContentTranslation),translate=useServerFn(translatePublicContent);
 const enabled=source!==preferredLanguage&&(requested||autoTranslate||auto)&&!!original.trim();
 const q=useQuery({queryKey:["content-translation",kind,id,preferredLanguage,original,user?.id],enabled,staleTime:300000,retry:false,queryFn:async()=>{
  const data={kind,id,target:preferredLanguage};const existing=await cache({data});if(existing)return existing;if(!user)throw new Error(uiCopy.u_d729583811);return translate({data});
 }});
 const label=q.isFetching?"…":q.data?(showOriginal?words.translation:words.original):words.translate;
 return <div className={`translated-content${compactControls ? " compact-translation" : ""}`}><p dir={q.data&&!showOriginal?languageDirection(preferredLanguage):"auto"} lang={q.data&&!showOriginal?preferredLanguage:undefined} className="whitespace-pre-wrap break-words"><EmojiText text={q.data&&!showOriginal?q.data.text:original}/></p>{source!==preferredLanguage&&<div className="translation-controls mt-1 flex flex-wrap items-center gap-2 text-xs"><Button size={compactControls ? "icon" : "sm"} variant="ghost" className={compactControls ? "comment-translate-button" : "h-7 px-1 text-xs text-primary"} aria-label={label} title={label} disabled={q.isFetching} onClick={()=>{setRequested(true);setShowOriginal(q.data?!showOriginal:false);}}><Languages size={compactControls ? 18 : 13}/>{!compactControls && label}</Button>{q.data&&!showOriginal&&<span className="translation-attribution text-muted-foreground">{uiCopy.u_a81d1b6ca9}{new Date(q.data.createdAt).toLocaleDateString(uiCopy.locale)}</span>}{q.isError&&<span role="status" className="translation-error text-muted-foreground">{q.error.message}</span>}</div>}</div>;
}
