import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useState } from "react";
import { useQuery,useMutation,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getRatingReviews,reviewQuickRating } from "@/lib/mekong/global-places.functions";
import { useMekong } from "./context";
import { AdminPagination } from "./admin-pagination";
export function AdminRatingReviews(){
 const uiCopy = useUiCopy();

 const {user,language}=useMekong(),en=language==="en";const [page,setPage]=useState(0),[note,setNote]=useState(""),[evidence,setEvidence]=useState<"none"|"receipt"|"business_attestation"|"independent_record">("none");
 const get=useServerFn(getRatingReviews),review=useServerFn(reviewQuickRating),client=useQueryClient();const q=useQuery({queryKey:["private","rating-reviews",user?.id,page],queryFn:()=>get({data:{page}})});
 const m=useMutation({mutationFn:({id,revision,approve}:{id:string;revision:number;approve:boolean})=>review({data:{id,revision,approve,evidence,note}}),onSuccess:()=>{client.invalidateQueries();toast(en?uiCopy.u_3d93db2f45:uiCopy.u_3d93db2f45);},onError:e=>toast.error(e.message)});
 return <section className="founder-section"><h2>{en?uiCopy.u_0f308b83cd:uiCopy.u_0f308b83cd}</h2>{q.isError&&<p role="alert">{q.error.message}</p>}{q.isPending&&<p>{en?uiCopy.u_577a1d5910:uiCopy.u_577a1d5910}</p>}{q.data?.rows.length===0&&<p className="muted-note py-4">{en?uiCopy.u_9bd1c99b43:uiCopy.u_9bd1c99b43}</p>}{!!q.data?.rows.length&&<><select aria-label={en?uiCopy.u_808855b378:uiCopy.u_808855b378} className="field-select my-3" value={evidence} onChange={e=>{const v=e.target.value;if(v==="none"||v==="receipt"||v==="business_attestation"||v==="independent_record")setEvidence(v);}}><option value="none">{en?uiCopy.u_611b27c37a:uiCopy.u_611b27c37a}</option><option value="receipt">{en?uiCopy.u_01cba5a2fd:uiCopy.u_01cba5a2fd}</option><option value="business_attestation">{en?uiCopy.u_69c44417fb:uiCopy.u_69c44417fb}</option><option value="independent_record">{en?uiCopy.u_27858c180b:uiCopy.u_27858c180b}</option></select><Textarea aria-label={en?uiCopy.u_cd985cdca7:uiCopy.u_cd985cdca7} value={note} onChange={e=>setNote(e.target.value)} maxLength={1000}/></>}{q.data?.rows.map(r=><div className="admin-row" key={r.id}><div><strong>{r.places?.name} · {r.stars}/5</strong><p>{r.visit_date} · {r.user_id}</p></div><div className="flex gap-2"><Button size="sm" disabled={m.isPending||evidence==="none"||note.trim().length<10||r.user_id===user?.id} onClick={()=>m.mutate({id:r.id,revision:r.revision,approve:true})}>{en?uiCopy.u_f983b01bb0:uiCopy.u_f983b01bb0}</Button><Button variant="outline" size="sm" disabled={m.isPending||note.trim().length<10||r.user_id===user?.id} onClick={()=>m.mutate({id:r.id,revision:r.revision,approve:false})}>{en?uiCopy.u_63bbfd75f6:uiCopy.u_63bbfd75f6}</Button></div></div>)}{q.data&&<AdminPagination page={page} total={q.data.total} onPage={setPage}/>}</section>;
}