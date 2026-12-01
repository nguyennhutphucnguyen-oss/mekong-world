import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useQuery,useMutation,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getQuickRatings,saveQuickRating } from "@/lib/mekong/global-places.functions";
import { useMekong } from "./context";
export function QuickRating({placeId,ownerId}:{placeId:string;ownerId:string|null}){
 const uiCopy = useUiCopy();

 const {user,language}=useMekong(),en=language==="en";const [stars,setStars]=useState(0),[date,setDate]=useState(""),[firsthand,setFirsthand]=useState(false);
 const get=useServerFn(getQuickRatings),save=useServerFn(saveQuickRating),client=useQueryClient();
 const q=useQuery({queryKey:["private","quick-rating",user?.id,placeId],queryFn:()=>get({data:placeId}),enabled:!!user});
 const m=useMutation({mutationFn:()=>{if(!firsthand)throw new Error(uiCopy.u_e45ca01db3);return save({data:{place_id:placeId,stars,visit_date:date,firsthand:true}});},onSuccess:state=>{client.invalidateQueries();toast(en?(state==="approved"?"Rating saved from your verified visit":"Rating saved privately for evidence review"):uiCopy.u_01a7c19d45);},onError:e=>toast.error(e.message)});
 if(!user||ownerId===user.id)return null;
 return <section className="business-claim-section"><h3>{en?uiCopy.u_f138bdb311:uiCopy.u_f138bdb311}</h3>{q.data&&<p className="muted-note my-3">{q.data.stars}/5 · {q.data.visit_date} · {q.data.status}{q.data.review_note&&` · ${q.data.review_note}`}</p>}<form className="grid gap-3 mt-3" onSubmit={e=>{e.preventDefault();m.mutate();}}><div className="rating-control">{[1,2,3,4,5].map(n=><Button key={n} type="button" size="icon" variant="ghost" aria-label={`${n} ${en?"stars":"sao"}`} aria-pressed={stars===n} onClick={()=>setStars(n)}><Star className={n<=stars?"text-gold":"text-muted-foreground"} fill={n<=stars?"currentColor":"none"}/></Button>)}</div><label className="field">{en?uiCopy.u_9ede2e4bf1:uiCopy.u_9ede2e4bf1}<Input aria-label={en?uiCopy.u_cf72bd0182:uiCopy.u_cf72bd0182} type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label><label className="evidence-row"><input type="checkbox" required checked={firsthand} onChange={e=>setFirsthand(e.target.checked)}/>{en?uiCopy.u_57d26b5b33:uiCopy.u_57d26b5b33}</label><Button className="justify-self-start" disabled={m.isPending||stars===0||!firsthand}>{en?uiCopy.u_079def3928:uiCopy.u_079def3928}</Button></form></section>;
}