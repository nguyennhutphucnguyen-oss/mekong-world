import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getMyBeautyFlow,saveBeautyFlow } from "@/lib/mekong/flow.functions";
import { MUSIC_MOODS,beautyFlowSchema } from "@/lib/mekong/flow";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
export function BeautyFlowSettings({postId}:{postId:string}){
 const uiCopy = useUiCopy();

 const get=useServerFn(getMyBeautyFlow);const q=useQuery({queryKey:["private","beauty-flow",postId],queryFn:()=>get({data:postId})});
 if(q.isPending)return <p>{uiCopy.u_6f9064e11f}</p>;if(q.isError)return <p role="alert">{uiCopy.u_a24508c988}</p>;
 return <SettingsForm key={q.data?.updated_at??postId} postId={postId} initial={q.data}/>;
}
function SettingsForm({postId,initial}:{postId:string;initial:Awaited<ReturnType<typeof getMyBeautyFlow>>|undefined}){
 const uiCopy = useUiCopy();

 const [enabled,setEnabled]=useState(initial?.enabled??false),[allowMusic,setAllowMusic]=useState(initial?.allow_music??false),[mood,setMood]=useState(initial?.mood??"chill");
 const save=useServerFn(saveBeautyFlow),client=useQueryClient();const m=useMutation({mutationFn:()=>save({data:beautyFlowSchema.parse({post_id:postId,enabled,allow_music:allowMusic,allow_cover:initial?.allow_cover??false,mood})}),onSuccess:()=>{toast.success(uiCopy.u_54d7305141);refreshMomentQueries(client);},onError:e=>toast.error(e.message)});
 return <details className="beauty-flow-controls"><summary>{uiCopy.u_bbc962937f}</summary><div className="grid gap-3 mt-4"><label className="evidence-row"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/>{uiCopy.u_093b733708}</label><label className="evidence-row"><input type="checkbox" checked={allowMusic} onChange={e=>setAllowMusic(e.target.checked)}/>{uiCopy.u_3db53e407a}</label><label className="field">{uiCopy.u_e28b03fdcc}<select aria-label={uiCopy.u_5b8395e452} className="field-select" value={mood} onChange={e=>setMood(e.target.value)}>{MUSIC_MOODS.map(c=><option key={c}>{c}</option>)}</select></label><Button onClick={()=>m.mutate()} disabled={m.isPending}>{uiCopy.u_ebde69aa0b}</Button></div></details>;
}
