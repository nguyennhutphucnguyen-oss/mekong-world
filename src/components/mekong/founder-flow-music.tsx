import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { useState } from "react";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getFounderMusic,saveFounderMusic } from "@/lib/mekong/flow.functions";
import { MUSIC_MOODS,musicTrackSchema } from "@/lib/mekong/flow";
import { supabase } from "@/integrations/supabase/client";
import { useMekong } from "./context";
type Track=Awaited<ReturnType<typeof getFounderMusic>>[number];
export function FounderFlowMusic(){
 const uiCopy = useUiCopy();

 const get=useServerFn(getFounderMusic);const q=useQuery({queryKey:["private","founder-flow-music"],queryFn:()=>get(),retry:false});const [selected,setSelected]=useState<Track|null>(null);
 if(q.isPending)return <p>{uiCopy.u_858ddbb15d}</p>;if(q.isError)return <p className="text-sm text-muted-foreground">{uiCopy.u_a591297a32}</p>;
 return <div className="grid gap-4"><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={()=>setSelected(null)}>{uiCopy.u_f2937efd80}</Button>{q.data.map(t=><Button key={t.id} variant="ghost" size="sm" onClick={()=>setSelected(t)}>{t.title} · {t.active?"active":"disabled"}</Button>)}</div><MusicForm key={selected?.id??"new"} initial={selected}/></div>;
}
function MusicForm({initial}:{initial:Track|null}){
 const uiCopy = useUiCopy();

 const secureUpload = useSecureUpload();
  const {user}=useMekong();const [file,setFile]=useState<File|null>(null),[title,setTitle]=useState(initial?.title??""),[author,setAuthor]=useState(initial?.author??""),[source,setSource]=useState(initial?.source_url??""),[license,setLicense]=useState(initial?.license??"CC0"),[licenseUrl,setLicenseUrl]=useState(initial?.license_url??""),[evidence,setEvidence]=useState(initial?.evidence??""),[moods,setMoods]=useState<string[]>(initial?.moods??["chill"]),[rights,setRights]=useState(false),[active,setActive]=useState(initial?.active??false);
 const fn=useServerFn(saveFounderMusic),client=useQueryClient();const save=useMutation({mutationFn:async()=>{if(!user)throw new Error(uiCopy.u_e5b963ae85);let path=initial?.path??"";if(file){if(file.size>20*1024*1024||!file.type.startsWith("audio/"))throw new Error(uiCopy.u_74d64b28b5);path=`${user.id}/${crypto.randomUUID()}.${file.name.split(".").pop()?.replace(/[^a-z0-9]/gi,"")||"audio"}`;const r=await secureUpload("flow-music", path,file,{contentType:file.type});if(r.error)throw new Error(r.error.message);}if(!path)throw new Error(uiCopy.u_e56d278be7);return fn({data:musicTrackSchema.parse({id:initial?.id??null,title,author,path,source_url:source,license,license_url:licenseUrl,evidence,moods,sync_allowed:rights,editing_allowed:rights,redistribution_allowed:rights,verified:rights,active})});},onSuccess:()=>{toast.success(uiCopy.u_64f8ae6985);client.invalidateQueries({queryKey:["private","founder-flow-music"]});client.invalidateQueries({queryKey:["flow"]});},onError:e=>toast.error(e.message)});
 return <form className="grid gap-3" onSubmit={e=>{e.preventDefault();save.mutate();}}><div className="field-row"><label className="field">{uiCopy.u_ea781849ab}<Input required value={title} onChange={e=>setTitle(e.target.value)} maxLength={150}/></label><label className="field">{uiCopy.u_b0cba12689}<Input required value={author} onChange={e=>setAuthor(e.target.value)} maxLength={150}/></label></div><label className="field">{uiCopy.u_d469490f65}<Input type="url" required value={source} onChange={e=>setSource(e.target.value)}/></label><div className="field-row"><select aria-label={uiCopy.u_f3576ae845} className="field-select" value={license} onChange={e=>setLicense(e.target.value)}>{["CC0","Public domain",uiCopy.u_a281c3923e].map(l=><option key={l}>{l}</option>)}</select><Input aria-label={uiCopy.u_be4a9626af} type="url" required placeholder={uiCopy.u_be4a9626af} value={licenseUrl} onChange={e=>setLicenseUrl(e.target.value)}/></div><Textarea aria-label={uiCopy.u_d32cd73aba} value={evidence} minLength={20} maxLength={2000} required placeholder={uiCopy.u_32ba332ecf} onChange={e=>setEvidence(e.target.value)}/><div className="flex flex-wrap gap-3">{MUSIC_MOODS.map(m=><label className="flex items-center gap-2 text-sm" key={m}><input type="checkbox" checked={moods.includes(m)} onChange={e=>setMoods(e.target.checked?[...moods,m]:moods.filter(v=>v!==m))}/>{m}</label>)}</div><Input aria-label={uiCopy.u_35b02c4abc} type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4" required={!initial} onChange={e=>setFile(e.target.files?.[0]??null)}/><label className="evidence-row"><input type="checkbox" required checked={rights} onChange={e=>setRights(e.target.checked)}/>{uiCopy.u_e0759d4017}</label><label className="evidence-row"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/>{uiCopy.u_2f77c2698f}</label><Button disabled={save.isPending||!rights}>{uiCopy.u_59fb42027a}</Button><p className="text-xs text-muted-foreground">{uiCopy.u_0c308a5656}</p></form>;
}
