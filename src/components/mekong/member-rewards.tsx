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
 const {user}=useMekong(); const [page,setPage]=useState(0); const get=useServerFn(getMyRewards);
 const q=useQuery({queryKey:["private","my-rewards",user?.id,page],queryFn:()=>get({data:{page}}),enabled:!!user});
 if(q.isPending)return <p aria-busy="true">{en?"Loading rewards…":"Đang tải phần thưởng…"}</p>;
 if(q.isError)return <p role="alert">{q.error.message}</p>;
 const {reference,shares,requests,total}=q.data;
 return <><FraudReviews/><section className="reward-reference"><div><h2>{en?"Future redemption reference":"Tham chiếu quy đổi tương lai"}</h2><strong>{reference.points_per_pi.toLocaleString()} Points = 1 Pi</strong><p className="muted-note">{en?"Reference only — not a payment, exchange value or payout promise.":"Chỉ tham chiếu — không phải thanh toán, giá trị trao đổi hoặc cam kết chi trả."}</p></div><div><span className="status-pill"><LockKeyhole size={14}/>{en?"Disabled":"Đã tắt"}</span><Button disabled className="mt-3"><LockKeyhole/>{en?"Request redemption":"Yêu cầu quy đổi"}</Button></div><small>{en?`${redeemable.toLocaleString()} redeemable Points · ${(referencePi(redeemable,reference.points_per_pi)??0).toLocaleString(undefined,{maximumFractionDigits:7})} Pi reference only`:`${redeemable.toLocaleString()} điểm có thể dùng · ${(referencePi(redeemable,reference.points_per_pi)??0).toLocaleString(undefined,{maximumFractionDigits:7})} Pi chỉ tham chiếu`}</small></section>
 <section className="founder-section"><h2>{en?"Verified share requests":"Yêu cầu xác minh chia sẻ"}</h2>{shares.length?<ul className="reward-history">{shares.map(s=><li key={s.id}><div className="reward-record-head"><a href={s.evidence_url} target="_blank" rel="noopener noreferrer" className="break-all">{s.evidence_url}</a><span className="status-pill">{s.status}</span></div>{s.status==="pending"&&<PendingShareCheck id={s.id} token={s.verification_token} en={en}/>} {s.review_note&&<p className="muted-note mt-2">{s.review_note}</p>}</li>)}</ul>:<p className="muted-note py-4">{en?"No share evidence submitted.":"Chưa gửi minh chứng chia sẻ."}</p>}</section>
 <section className="founder-section"><h2>{en?"Redemption requests":"Yêu cầu quy đổi"}</h2>{requests.length?<ul className="reward-history">{requests.map(r=><li key={r.id}>{r.points.toLocaleString()} Points · {r.status}<small>{r.reason}</small></li>)}</ul>:<p className="muted-note py-4">{en?"No requests. Redemption and Pi payouts require explicit authorization, funding and compliance.":"Chưa có yêu cầu. Quy đổi và chi trả Pi cần cho phép rõ ràng, tài trợ và tuân thủ quy định."}</p>}</section><AdminPagination page={page} total={total} onPage={setPage}/></>;
}

function PendingShareCheck({id,token,en}:{id:string;token:string;en:boolean}) {
 const check=useServerFn(checkPublicShare),client=useQueryClient();
 const m=useMutation({mutationFn:()=>check({data:id}),onSuccess:r=>{client.invalidateQueries();toast(r.reason);},onError:e=>toast.error(e.message)});
 return <div className="grid gap-3 mt-3"><Input aria-label={en?"Public share ownership code":"Mã sở hữu chia sẻ công khai"} readOnly value={`MW-${token}`}/><Button variant="outline" size="sm" disabled={m.isPending} onClick={()=>m.mutate()}>{en?"Check public Bluesky share":"Kiểm tra chia sẻ Bluesky"}</Button></div>;
}
