import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { toast } from "sonner";
import { checkPublicShare } from "@/lib/mekong/fraud.functions";
import { Input } from "@/components/ui/input";
import { FraudReviews } from "@/components/mekong/fraud-reviews";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMyRewards } from "@/lib/mekong/rewards.functions";
import { referencePi } from "@/lib/mekong/rewards";
import { AdminPagination } from "./admin-pagination";
import { useMekong } from "./context";
export function MemberRewards({en,redeemable}:{en:boolean;redeemable:number}) {
 const uiCopy = useUiCopy();

 const {user}=useMekong(); const [page,setPage]=useState(0); const get=useServerFn(getMyRewards);
 const q=useQuery({queryKey:["private","my-rewards",user?.id,page],queryFn:()=>get({data:{page}}),enabled:!!user});
 if(q.isPending)return <p aria-busy="true">{en?uiCopy.u_6293b53664:uiCopy.u_6293b53664}</p>;
 if(q.isError)return <p role="alert">{q.error.message}</p>;
 const {reference,shares,requests,total}=q.data;
 return <><FraudReviews/><section className="reward-reference"><div><h2>{en?uiCopy.u_65d2f88c93:uiCopy.u_65d2f88c93}</h2><strong>{reference.points_per_pi.toLocaleString(uiCopy.locale)}{uiCopy.u_2bb7d471d9}</strong><p className="muted-note">{en?uiCopy.u_f08f1c10f3:uiCopy.u_f08f1c10f3}</p></div><div><span className="status-pill"><LockKeyhole size={14}/>{en?uiCopy.u_47fd4e621b:uiCopy.u_47fd4e621b}</span><Button disabled className="mt-3"><LockKeyhole/>{en?uiCopy.u_df8d3e378f:uiCopy.u_df8d3e378f}</Button></div><small>{en?formatUi(uiCopy.u_f2641ef297, [redeemable.toLocaleString(), (referencePi(redeemable,reference.points_per_pi)??0).toLocaleString(undefined,{maximumFractionDigits:7})]):formatUi(uiCopy.u_f2641ef297, [redeemable.toLocaleString(), (referencePi(redeemable,reference.points_per_pi)??0).toLocaleString(undefined,{maximumFractionDigits:7})])}</small></section>
 <section className="founder-section"><h2>{en?uiCopy.u_5039b5654e:uiCopy.u_5039b5654e}</h2>{shares.length?<ul className="reward-history">{shares.map(s=><li key={s.id}><div className="reward-record-head"><a href={s.evidence_url} target="_blank" rel="noopener noreferrer" className="break-all">{s.evidence_url}</a><span className="status-pill">{s.status}</span></div>{s.status==="pending"&&<PendingShareCheck id={s.id} token={s.verification_token} en={en}/>} {s.review_note&&<p className="muted-note mt-2">{s.review_note}</p>}</li>)}</ul>:<p className="muted-note py-4">{en?uiCopy.u_7e78bfe585:uiCopy.u_7e78bfe585}</p>}</section>
 <section className="founder-section"><h2>{en?uiCopy.u_df8d3e378f:uiCopy.u_df8d3e378f}</h2>{requests.length?<ul className="reward-history">{requests.map(r=><li key={r.id}>{r.points.toLocaleString(uiCopy.locale)}{uiCopy.u_25b27bc695}{r.status}<small>{r.reason}</small></li>)}</ul>:<p className="muted-note py-4">{en?uiCopy.u_af4b9ecd83:uiCopy.u_af4b9ecd83}</p>}</section><AdminPagination page={page} total={total} onPage={setPage}/></>;
}

function PendingShareCheck({id,token,en}:{id:string;token:string;en:boolean}) {
 const uiCopy = useUiCopy();

 const check=useServerFn(checkPublicShare),client=useQueryClient();
 const m=useMutation({mutationFn:()=>check({data:id}),onSuccess:r=>{client.invalidateQueries();toast(r.reason);},onError:e=>toast.error(e.message)});
 return <div className="grid gap-3 mt-3"><Input aria-label={en?uiCopy.u_c9ef7e33d4:uiCopy.u_c9ef7e33d4} readOnly value={`MW-${token}`}/><Button variant="outline" size="sm" disabled={m.isPending} onClick={()=>m.mutate()}>{en?uiCopy.u_ff41668666:uiCopy.u_ff41668666}</Button></div>;
}
