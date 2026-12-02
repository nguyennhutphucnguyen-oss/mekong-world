import { MemberIdentity } from "./identity-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Save, Award, Ban } from "lucide-react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { saveBadge, awardBadge } from "@/lib/mekong/passport.functions";
import { getAdminMembers } from "@/lib/mekong/admin.functions";
import { badgeSchema } from "@/lib/mekong/passport";
type Badge=z.infer<typeof badgeSchema>;
export function PassportBadgeEditor({badge,en,reason}:{badge:Badge;en:boolean;reason:string}) {
 const uiCopy = useUiCopy();

 const [draft,setDraft]=useState(badge); const [search,setSearch]=useState("");const [member,setMember]=useState("");const client=useQueryClient();
 const save=useServerFn(saveBadge),award=useServerFn(awardBadge),members=useServerFn(getAdminMembers);
 const people=useQuery({queryKey:["private","badge-members",search],queryFn:()=>members({data:{search,page:0,filter:"active"}})});
 const awards=useQuery({queryKey:["private","badge-awards",badge.id],queryFn:async()=>{const r=await supabase.from("passport_badge_awards").select("id,user_id,evidence,awarded_at").eq("badge_id",badge.id).is("revoked_at",null).order("awarded_at",{ascending:false}).limit(25);if(r.error)throw new Error(r.error.message);return r.data;}});
 const done=()=>{client.invalidateQueries({queryKey:["private"]});client.invalidateQueries({queryKey:["passport-identity"]});toast.success(en?uiCopy.u_3107a0e105:uiCopy.u_3107a0e105);};
 const update=useMutation({mutationFn:()=>save({data:{badge:{...draft,active:false},reason}}),onSuccess:done,onError:e=>toast.error(e.message)});
 const change=useMutation({mutationFn:({id,revoke}:{id:string;revoke:boolean})=>award({data:{user_id:id,badge:badge.id,revoke,reason}}),onSuccess:done,onError:e=>toast.error(e.message)});
 const valid=badgeSchema.safeParse(draft).success&&reason.trim().length>=10;
 return <div className="badge-management"><div className="flex items-center gap-3"><Award className="text-gold"/><h3>{en?badge.en:badge.vi}</h3><span className="status-pill">{en?uiCopy.u_47fd4e621b:uiCopy.u_47fd4e621b}</span></div><div className="field-row mt-4"><label className="field">{en?uiCopy.u_a6c15a9329:uiCopy.u_a6c15a9329}<Input value={draft.en} maxLength={60} onChange={e=>setDraft({...draft,en:e.target.value})}/></label><label className="field">{en?uiCopy.u_466bb7440d:uiCopy.u_466bb7440d}<Input value={draft.vi} maxLength={60} onChange={e=>setDraft({...draft,vi:e.target.value})}/></label></div><label className="field">{en?uiCopy.u_4763b42396:uiCopy.u_4763b42396}<Input type="number" min={0} max={1000000000} value={draft.min_points} onChange={e=>setDraft({...draft,min_points:Number(e.target.value)})}/></label><label className="privacy-toggle"><input type="checkbox" checked={draft.require_business} onChange={e=>setDraft({...draft,require_business:e.target.checked})}/><span>{en?uiCopy.u_9e9f795e04:uiCopy.u_9e9f795e04}</span></label><label className="field">{en?uiCopy.u_291cbad53a:uiCopy.u_291cbad53a}<Textarea value={draft.criteria} maxLength={1000} onChange={e=>setDraft({...draft,criteria:e.target.value})}/></label><Button variant="outline" disabled={!valid||update.isPending} onClick={()=>update.mutate()}><Save/>{en?uiCopy.u_e36878ad7c:uiCopy.u_e36878ad7c}</Button>
 <div className="badge-award-controls"><label className="field">{en?uiCopy.u_bffdd0faf3:uiCopy.u_bffdd0faf3}<Input value={search} maxLength={100} onChange={e=>{setSearch(e.target.value);setMember("");}}/></label><label className="field">{en?uiCopy.u_cd264c4a8f:uiCopy.u_cd264c4a8f}<Select value={member} onValueChange={setMember}><SelectTrigger><SelectValue placeholder={uiCopy.u_d6a349f24e}/></SelectTrigger><SelectContent>{people.data?.members.map(m=><SelectItem key={m.id} value={m.id}><MemberIdentity name={m.username} userId={m.id}/></SelectItem>)}</SelectContent></Select></label><Button disabled={!badge.active||!member||!valid||change.isPending} onClick={()=>change.mutate({id:member,revoke:false})}><Award/>{en?uiCopy.u_be31153ee3:uiCopy.u_be31153ee3}</Button><p className="muted-note">{en?uiCopy.u_0d3d83ed37:uiCopy.u_0d3d83ed37}</p></div>
 {awards.isError&&<p role="alert">{awards.error.message}</p>}{awards.data?.map(a=><div key={a.id} className="badge-award-row"><span className="break-all"><MemberIdentity name={people.data?.members.find(m=>m.id===a.user_id)?.username??a.user_id} userId={a.user_id}/><small className="block muted-note">{a.evidence}</small></span><Button variant="outline" size="sm" disabled={!valid||change.isPending} onClick={()=>change.mutate({id:a.user_id,revoke:true})}><Ban/>{en?uiCopy.u_05cce97f74:uiCopy.u_05cce97f74}</Button></div>)}
 </div>;
}
