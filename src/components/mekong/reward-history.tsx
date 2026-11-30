import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp } from "lucide-react";
export function RewardHistory({ rows, en }: { rows: {id:string;kind:string;amount:number;reason:string;created_at:string;reward_type?:string;metadata?:unknown}[]; en:boolean }) {
  const [open,setOpen]=useState<string|null>(null);
  return rows.length ? <ul className="reward-history">{rows.map(h=><li key={h.id}>
    <div className="reward-record-head"><div><strong>{h.reason}</strong><small>{new Date(h.created_at).toLocaleString(en?"en-GB":"vi-VN")}</small></div><strong className="text-primary">{h.kind==="earn"?"+":"−"}{h.amount.toLocaleString()}</strong><Button size="icon" variant="ghost" aria-label={en?"Transaction details":"Chi tiết giao dịch"} aria-expanded={open===h.id} onClick={()=>setOpen(open===h.id?null:h.id)}>{open===h.id?<ChevronUp/>:<ChevronDown/>}</Button></div>
    {open===h.id&&<dl className="reward-transaction-details"><dt>{en?"Transaction ID":"Mã giao dịch"}</dt><dd>{h.id}</dd><dt>{en?"Type":"Loại"}</dt><dd>{h.reward_type??h.kind}</dd><dt>{en?"Status":"Trạng thái"}</dt><dd>{en?"Recorded Points — not a payment":"Điểm đã ghi nhận — không phải thanh toán"}</dd></dl>}
  </li>)}</ul> : <p className="muted-note py-6">{en?"No reward transactions yet.":"Chưa có giao dịch điểm thưởng."}</p>;
}
