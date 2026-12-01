import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
 const uiCopy = useUiCopy();

 const [url,setUrl]=useState(""); const [note,setNote]=useState(""); const client=useQueryClient(); const send=useServerFn(submitShareEvidence);
 const check=useServerFn(checkPublicShare);
 const mutation=useMutation({mutationFn:()=>send({data:{post_id:postId,evidence_url:url,note}}),onSuccess:()=>{client.invalidateQueries({queryKey:["private"]});toast.success(en?uiCopy.u_21743f7c0b:uiCopy.u_21743f7c0b);},onError:e=>toast.error(e.message)});
 const verify=useMutation({mutationFn:()=>{if(!mutation.data)throw new Error(uiCopy.u_6e859f46e4);return check({data:mutation.data.id});},onSuccess:r=>{client.invalidateQueries();toast(r.reason);if(r.approved)onClose();},onError:e=>toast.error(e.message)});
 return <Dialog open onOpenChange={v=>{if(!v&&!mutation.isPending)onClose();}}><DialogContent className="reward-dialog"><DialogHeader><DialogTitle>{en?uiCopy.u_fe3dc17066:uiCopy.u_fe3dc17066}</DialogTitle><DialogDescription>{en?uiCopy.u_b3e1fe329d:uiCopy.u_b3e1fe329d}</DialogDescription></DialogHeader>{mutation.data?<div className="grid gap-4"><label className="field">{en?uiCopy.u_8974f474e9:uiCopy.u_8974f474e9}<Input readOnly value={`MW-${mutation.data.token}`}/></label><a href={mutation.data.canonical} className="break-all text-primary">{mutation.data.canonical}</a><Button disabled={verify.isPending} onClick={()=>verify.mutate()}>{en?uiCopy.u_33ab759390:uiCopy.u_33ab759390}</Button><Button variant="outline" onClick={onClose}>{en?uiCopy.u_eb568ae97a:uiCopy.u_eb568ae97a}</Button></div>:<form onSubmit={e=>{e.preventDefault();mutation.mutate();}} className="grid gap-4"><label className="field">{en?uiCopy.u_37fd2a799d:uiCopy.u_37fd2a799d}<Input type="url" required value={url} onChange={e=>setUrl(e.target.value)} maxLength={1000}/></label><label className="field">{en?uiCopy.u_d3ac9162a9:uiCopy.u_d3ac9162a9}<Textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1000}/></label><Button type="submit" disabled={mutation.isPending}>{en?uiCopy.u_894626853a:uiCopy.u_894626853a}</Button></form>}</DialogContent></Dialog>;
}
