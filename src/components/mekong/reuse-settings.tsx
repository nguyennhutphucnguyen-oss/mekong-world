import { MemberIdentity } from "./identity-badge";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useState } from "react";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Globe, MessageCircle, Download, AtSign, Ban, ChevronRight, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getContentPrivacy,saveContentPrivacy,getBlockedMembers,setMemberBlocked } from "@/lib/mekong/content-privacy.functions";
import type { ContentPrivacy } from "@/lib/mekong/content-privacy";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { useMekong } from "./context";
const fields=[
 {key:"audience",icon:Globe,vi:UI_COPY.vi.u_1fe061203e,en:UI_COPY.en.u_1fe061203e,options:[["public",UI_COPY.vi.u_cde252312d,UI_COPY.en.u_cde252312d],["followers",UI_COPY.vi.u_1de0df2510,UI_COPY.en.u_1de0df2510],["only_me",UI_COPY.vi.u_81ba1790f1,UI_COPY.en.u_81ba1790f1]]},
 {key:"comments_policy",icon:MessageCircle,vi:UI_COPY.vi.u_4f554bc858,en:UI_COPY.en.u_4f554bc858,options:[["everyone",UI_COPY.vi.u_1b6c02ee4e,UI_COPY.en.u_1b6c02ee4e],["followers",UI_COPY.vi.u_1de0df2510,UI_COPY.en.u_1de0df2510],["off",UI_COPY.vi.u_7b6d4dd04b,UI_COPY.en.u_7b6d4dd04b]]},
 {key:"sharing_policy",icon:Download,vi:UI_COPY.vi.u_c8f779fae9,en:UI_COPY.en.u_c8f779fae9,options:[["everyone",UI_COPY.vi.u_1b6c02ee4e,UI_COPY.en.u_1b6c02ee4e],["followers",UI_COPY.vi.u_1de0df2510,UI_COPY.en.u_1de0df2510],["nobody",UI_COPY.vi.u_d37366eb2a,UI_COPY.en.u_d37366eb2a]]},
 {key:"tagging_policy",icon:AtSign,vi:UI_COPY.vi.u_54a8d6e1fa,en:UI_COPY.en.u_54a8d6e1fa,options:[["everyone",UI_COPY.vi.u_1b6c02ee4e,UI_COPY.en.u_1b6c02ee4e],["followers",UI_COPY.vi.u_1de0df2510,UI_COPY.en.u_1de0df2510],["nobody",UI_COPY.vi.u_d37366eb2a,UI_COPY.en.u_d37366eb2a]]}
] as const;
export function ReuseSettings(){
 const uiCopy = useUiCopy();

 const {language,user}=useMekong(),en=language==="en",get=useServerFn(getContentPrivacy),save=useServerFn(saveContentPrivacy),client=useQueryClient(),blocksFn=useServerFn(getBlockedMembers),blockFn=useServerFn(setMemberBlocked);
 const [sheet,setSheet]=useState<string|null>(null);
 const q=useQuery({queryKey:["private","content-privacy",user?.id],queryFn:()=>get(),retry:false});
 const blocks=useQuery({queryKey:["private","blocked-members",user?.id],queryFn:()=>blocksFn(),enabled:sheet==="blocks",retry:false});
 const m=useMutation({mutationFn:(data:ContentPrivacy)=>save({data}),onSuccess:()=>{void client.invalidateQueries({queryKey:["private","content-privacy"]});setSheet(null);toast.success(en?uiCopy.u_db8c42083f:uiCopy.u_db8c42083f);},onError:e=>toast.error(e.message)});
 const unblock=useMutation({mutationFn:(id:string)=>blockFn({data:{id,blocked:false}}),onSuccess:()=>{void client.invalidateQueries({queryKey:["private","blocked-members"]});refreshMomentQueries(client);},onError:e=>toast.error(e.message)});
 if(!q.data)return <p role={q.isError?"alert":"status"}>{q.isError?(en?uiCopy.u_2f5e0a00dd:uiCopy.u_2f5e0a00dd):"…"}</p>;
 const current=fields.find(f=>f.key===sheet);
 const row=(f:typeof fields[number])=><Button key={f.key} type="button" variant="ghost" className="privacy-setting-row" onClick={()=>setSheet(f.key)}><f.icon/><span><strong>{en?f.en:f.vi}</strong><small>{f.options.find(o=>o[0]===q.data?.[f.key])?.[en?2:1]}</small></span><ChevronRight/></Button>;
 return <section><h2 className="text-lg font-semibold mb-4">{en?uiCopy.u_15541185c5:uiCopy.u_15541185c5}</h2><div className="divide-y divide-border">
 {fields.slice(0,3).map(row)}
 {fields.slice(3).map(row)}<Button variant="ghost" className="privacy-setting-row" onClick={()=>setSheet("blocks")}><Ban/><span><strong>{en?uiCopy.u_3301663f00:uiCopy.u_3301663f00}</strong></span><ChevronRight/></Button>
 </div><p className="text-sm text-muted-foreground mt-4">{en?uiCopy.u_2c5aa4c0a1:uiCopy.u_2c5aa4c0a1}</p>
 <Sheet open={sheet!==null} onOpenChange={open=>{if(!open)setSheet(null);}}><SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto"><SheetHeader><SheetTitle>{current?(en?current.en:current.vi):(en?uiCopy.u_3301663f00:uiCopy.u_3301663f00)}</SheetTitle></SheetHeader>
 {current?<div role="radiogroup" className="grid mt-4">{current.options.map(([value,vi,label])=><Button key={value} role="radio" aria-checked={q.data?.[current.key]===value} variant="ghost" className="min-h-12 justify-start" disabled={m.isPending} onClick={()=>q.data&&m.mutate({...q.data,[current.key]:value})}>{en?label:vi}{q.data?.[current.key]===value&&<Check className="ml-auto text-primary"/>}</Button>)}</div>:<div className="grid mt-4 gap-3">{blocks.isPending?<p role="status">…</p>:blocks.isError?<p role="alert">{blocks.error.message}</p>:blocks.data?.length?blocks.data.map(b=><div key={b.blocked_id} className="flex items-center justify-between gap-3"><MemberIdentity name={b.profiles?.username??b.profiles?.handle??(en?uiCopy.u_cd264c4a8f:uiCopy.u_cd264c4a8f)} userId={b.blocked_id}/><Button variant="outline" disabled={unblock.isPending} onClick={()=>unblock.mutate(b.blocked_id)}>{en?uiCopy.u_940e39a6c8:uiCopy.u_940e39a6c8}</Button></div>):<p className="text-muted-foreground">{en?uiCopy.u_6a54be317a:uiCopy.u_6a54be317a}</p>}</div>}
 </SheetContent></Sheet></section>;
}
