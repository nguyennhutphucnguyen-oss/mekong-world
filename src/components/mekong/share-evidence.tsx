import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { submitShareEvidence } from "@/lib/mekong/rewards.functions";
import { checkPublicShare } from "@/lib/mekong/fraud.functions";
export function ShareEvidence({postId,en,onClose}:{postId:string;en:boolean;onClose:()=>void}) {
 const [url,setUrl]=useState(""); const [note,setNote]=useState(""); const client=useQueryClient(); const send=useServerFn(submitShareEvidence);
 const check=useServerFn(checkPublicShare);
 const mutation=useMutation({mutationFn:()=>send({data:{post_id:postId,evidence_url:url,note}}),onSuccess:()=>{client.invalidateQueries({queryKey:["private"]});toast.success(en?"Share evidence saved":"Đã lưu minh chứng chia sẻ");},onError:e=>toast.error(e.message)});
 const verify=useMutation({mutationFn:()=>{if(!mutation.data)throw new Error("Submit evidence first");return check({data:mutation.data.id});},onSuccess:r=>{client.invalidateQueries();toast(r.reason);if(r.approved)onClose();},onError:e=>toast.error(e.message)});
 return <Dialog open onOpenChange={v=>{if(!v&&!mutation.isPending)onClose();}}><DialogContent className="reward-dialog"><DialogHeader><DialogTitle>{en?"Verify your share":"Xác minh chia sẻ"}</DialogTitle><DialogDescription>{en?"Verified public shares earn +3 Points. Copied links and self-shares earn nothing. Other providers need founder review.":"+3 điểm sau khi nhà sáng lập xác minh chia sẻ công khai. Sao chép liên kết và tự chia sẻ không nhận điểm."}</DialogDescription></DialogHeader>{mutation.data?<div className="grid gap-4"><label className="field">{en?"Bluesky public ownership code":"Mã sở hữu bài Bluesky"}<Input readOnly value={`MW-${mutation.data.token}`}/></label><a href={mutation.data.canonical} className="break-all text-primary">{mutation.data.canonical}</a><Button disabled={verify.isPending} onClick={()=>verify.mutate()}>{en?"Check public Bluesky post":"Kiểm tra bài Bluesky"}</Button><Button variant="outline" onClick={onClose}>{en?"Keep for founder review":"Giữ để sáng lập xét duyệt"}</Button></div>:<form onSubmit={e=>{e.preventDefault();mutation.mutate();}} className="grid gap-4"><label className="field">{en?"Public share evidence URL":"Liên kết minh chứng công khai"}<Input type="url" required value={url} onChange={e=>setUrl(e.target.value)} maxLength={1000}/></label><label className="field">{en?"Optional context":"Ngữ cảnh (không bắt buộc)"}<Textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1000}/></label><Button type="submit" disabled={mutation.isPending}>{en?"Submit evidence":"Gửi minh chứng"}</Button></form>}</DialogContent></Dialog>;
}
