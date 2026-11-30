import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { submitShareEvidence } from "@/lib/mekong/rewards.functions";
export function ShareEvidence({postId,en,onClose}:{postId:string;en:boolean;onClose:()=>void}) {
 const [url,setUrl]=useState(""); const [note,setNote]=useState(""); const client=useQueryClient(); const send=useServerFn(submitShareEvidence);
 const mutation=useMutation({mutationFn:()=>send({data:{post_id:postId,evidence_url:url,note}}),onSuccess:()=>{client.invalidateQueries({queryKey:["private"]});toast.success(en?"Share evidence submitted for founder review":"Đã gửi minh chứng cho nhà sáng lập xét duyệt");onClose();},onError:e=>toast.error(e.message)});
 return <Dialog open onOpenChange={v=>{if(!v&&!mutation.isPending)onClose();}}><DialogContent className="reward-dialog"><DialogHeader><DialogTitle>{en?"Verify your share":"Xác minh chia sẻ"}</DialogTitle><DialogDescription>{en?"+3 Points only after the founder verifies your public share. Copied links and self-shares earn no Points.":"+3 điểm sau khi nhà sáng lập xác minh chia sẻ công khai. Sao chép liên kết và tự chia sẻ không nhận điểm."}</DialogDescription></DialogHeader><form onSubmit={e=>{e.preventDefault();mutation.mutate();}} className="grid gap-4"><label className="field">{en?"Public share evidence URL":"Liên kết minh chứng công khai"}<Input type="url" required value={url} onChange={e=>setUrl(e.target.value)} maxLength={1000}/></label><label className="field">{en?"Optional context":"Ngữ cảnh (không bắt buộc)"}<Textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1000}/></label><Button type="submit" disabled={mutation.isPending}>{en?"Submit evidence":"Gửi minh chứng"}</Button></form></DialogContent></Dialog>;
}
