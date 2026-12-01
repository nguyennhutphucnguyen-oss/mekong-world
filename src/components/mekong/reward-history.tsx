import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp } from "lucide-react";
export function RewardHistory({ rows, en }: { rows: {id:string;kind:string;amount:number;reason:string;created_at:string;reward_type?:string;metadata?:unknown}[]; en:boolean }) {
 const uiCopy = useUiCopy();

  const [open,setOpen]=useState<string|null>(null);
  return rows.length ? <ul className="reward-history">{rows.map(h=><li key={h.id}>
    <div className="reward-record-head"><div><strong>{h.reason}</strong><small>{new Date(h.created_at).toLocaleString(uiCopy.locale)}</small></div><strong className="text-primary">{h.kind==="earn"?"+":"−"}{h.amount.toLocaleString(uiCopy.locale)}</strong><Button size="icon" variant="ghost" aria-label={en?uiCopy.u_c2582364a4:uiCopy.u_c2582364a4} aria-expanded={open===h.id} onClick={()=>setOpen(open===h.id?null:h.id)}>{open===h.id?<ChevronUp/>:<ChevronDown/>}</Button></div>
    {open===h.id&&<dl className="reward-transaction-details"><dt>{en?uiCopy.u_5e5204c507:uiCopy.u_5e5204c507}</dt><dd>{h.id}</dd><dt>{en?uiCopy.u_5401d32aca:uiCopy.u_5401d32aca}</dt><dd>{h.reward_type??h.kind}</dd><dt>{en?uiCopy.u_e03c1401e3:uiCopy.u_e03c1401e3}</dt><dd>{en?uiCopy.u_c4988d45cc:uiCopy.u_c4988d45cc}</dd></dl>}
  </li>)}</ul> : <p className="muted-note py-6">{en?uiCopy.u_dd3b33133f:uiCopy.u_dd3b33133f}</p>;
}
