import { useState } from "react";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ShieldCheck,Check,X,Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getFraudCases,reviewFraudCase,appealFraudCase } from "@/lib/mekong/fraud.functions";
import { AdminPagination } from "./admin-pagination";
import { useMekong } from "./context";
export function FraudReviews({admin=false}:{admin?:boolean}){
 const {user,language}=useMekong(),en=language==="en";const [page,setPage]=useState(0),[reason,setReason]=useState("");const client=useQueryClient();
 const get=useServerFn(getFraudCases),review=useServerFn(reviewFraudCase),appeal=useServerFn(appealFraudCase);
 const q=useQuery({queryKey:["private","fraud",user?.id,admin,page],queryFn:()=>get({data:{admin,page}}),enabled:!!user});
 const change=useMutation({mutationFn:({id,clear}:{id:string;clear:boolean})=>admin?review({data:{id,clear,reason}}):appeal({data:{id,reason}}),onSuccess:()=>{client.invalidateQueries();setReason("");toast.success(en?"Review recorded":"Đã ghi nhận xét duyệt");},onError:e=>toast.error(e.message)});
 return <section className="founder-section"><h2 className="flex items-center gap-2"><ShieldCheck/>{en?"Engagement integrity":"Tính toàn vẹn tương tác"}</h2>{q.isPending&&<p aria-busy="true">{en?"Loading reviews…":"Đang tải…"}</p>}{q.isError&&<p role="alert">{q.error.message}</p>}{q.data?.rows.length===0&&<p className="muted-note py-4">{en?"No reward integrity cases.":"Không có trường hợp điểm cần xét."}</p>}{!!q.data?.rows.length&&<label className="field my-4">{en?(admin?"Evidence and review reason":"Appeal reason"):"Lý do xét duyệt / khiếu nại"}<Textarea aria-label={en?"Fraud review reason":"Lý do xét duyệt"} value={reason} onChange={e=>setReason(e.target.value)} minLength={10} maxLength={1000}/></label>}
 <ul className="reward-history">{q.data?.rows.map(c=><li key={c.id}><div className="reward-record-head"><strong>{c.reward_type}</strong><span className="status-pill">{c.status}</span></div>{admin&&<small className="break-all">{c.user_id} · {c.post_id}</small>}<p>{c.signals.join(" · ").replaceAll("_"," ")}</p><p className="muted-note">{c.review_note|| (en?"Reward held; your interaction remains available.":"Điểm tạm giữ; tương tác vẫn được giữ.")}</p>{c.fraud_appeals.map(a=><blockquote key={a.id} className="my-3">{a.reason}</blockquote>)}{c.status!=="cleared"&&<div className="flex flex-wrap gap-2 mt-3">{admin?<><Button size="sm" disabled={change.isPending||reason.trim().length<10||c.user_id===user?.id} onClick={()=>change.mutate({id:c.id,clear:true})}><Check/>{en?"Clear & release":"Xác minh & trả điểm"}</Button><Button size="sm" variant="outline" disabled={change.isPending||reason.trim().length<10||c.user_id===user?.id||c.status==="confirmed"} onClick={()=>change.mutate({id:c.id,clear:false})}><X/>{en?"Confirm fraud":"Xác nhận gian lận"}</Button></>:<Button size="sm" variant="outline" disabled={change.isPending||reason.trim().length<10||c.fraud_appeals.length>0} onClick={()=>change.mutate({id:c.id,clear:false})}><Send/>{en?"Appeal":"Khiếu nại"}</Button>}</div>}</li>)}</ul>{q.data&&<AdminPagination page={page} total={q.data.total} onPage={setPage}/>}</section>;
}