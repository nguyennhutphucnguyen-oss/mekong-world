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
 const [draft,setDraft]=useState(badge); const [search,setSearch]=useState("");const [member,setMember]=useState("");const client=useQueryClient();
 const save=useServerFn(saveBadge),award=useServerFn(awardBadge),members=useServerFn(getAdminMembers);
 const people=useQuery({queryKey:["private","badge-members",search],queryFn:()=>members({data:{search,page:0,filter:"active"}})});
 const awards=useQuery({queryKey:["private","badge-awards",badge.id],queryFn:async()=>{const r=await supabase.from("passport_badge_awards").select("id,user_id,evidence,awarded_at").eq("badge_id",badge.id).is("revoked_at",null).order("awarded_at",{ascending:false}).limit(25);if(r.error)throw new Error(r.error.message);return r.data;}});
 const done=()=>{client.invalidateQueries({queryKey:["private"]});client.invalidateQueries({queryKey:["passport-identity"]});toast.success(en?"Badge change recorded":"Đã ghi nhận thay đổi huy hiệu");};
 const update=useMutation({mutationFn:()=>save({data:{badge:{...draft,active:false},reason}}),onSuccess:done,onError:e=>toast.error(e.message)});
 const change=useMutation({mutationFn:({id,revoke}:{id:string;revoke:boolean})=>award({data:{user_id:id,badge:badge.id,revoke,reason}}),onSuccess:done,onError:e=>toast.error(e.message)});
 const valid=badgeSchema.safeParse(draft).success&&reason.trim().length>=10;
 return <div className="badge-management"><div className="flex items-center gap-3"><Award className="text-gold"/><h3>{en?badge.en:badge.vi}</h3><span className="status-pill">{en?"Inactive":"Đã tắt"}</span></div><div className="field-row mt-4"><label className="field">{en?"English badge name":"Tên huy hiệu tiếng Anh"}<Input value={draft.en} maxLength={60} onChange={e=>setDraft({...draft,en:e.target.value})}/></label><label className="field">{en?"Vietnamese badge name":"Tên huy hiệu tiếng Việt"}<Input value={draft.vi} maxLength={60} onChange={e=>setDraft({...draft,vi:e.target.value})}/></label></div><label className="field">{en?"Minimum lifetime Points":"Điểm trọn đời tối thiểu"}<Input type="number" min={0} max={1000000000} value={draft.min_points} onChange={e=>setDraft({...draft,min_points:Number(e.target.value)})}/></label><label className="privacy-toggle"><input type="checkbox" checked={draft.require_business} onChange={e=>setDraft({...draft,require_business:e.target.checked})}/><span>{en?"Requires an approved verified business":"Yêu cầu doanh nghiệp đã xác minh"}</span></label><label className="field">{en?"Founder-reviewed eligibility criteria":"Điều kiện do nhà sáng lập xét duyệt"}<Textarea value={draft.criteria} maxLength={1000} onChange={e=>setDraft({...draft,criteria:e.target.value})}/></label><Button variant="outline" disabled={!valid||update.isPending} onClick={()=>update.mutate()}><Save/>{en?"Save inactive badge":"Lưu huy hiệu đang tắt"}</Button>
 <div className="badge-award-controls"><label className="field">{en?"Find member":"Tìm thành viên"}<Input value={search} maxLength={100} onChange={e=>{setSearch(e.target.value);setMember("");}}/></label><label className="field">{en?"Member":"Thành viên"}<select className="field-select" value={member} onChange={e=>setMember(e.target.value)}><option value="">{en?"Select member":"Chọn thành viên"}</option>{people.data?.members.map(m=><option key={m.id} value={m.id}>{m.username}</option>)}</select></label><Button disabled={!badge.active||!member||!valid||change.isPending} onClick={()=>change.mutate({id:member,revoke:false})}><Award/>{en?"Award badge (inactive)":"Trao huy hiệu (đã tắt)"}</Button><p className="muted-note">{en?"Awarding remains unavailable while founding badges are inactive.":"Chưa thể trao huy hiệu khi huy hiệu sáng lập đang tắt."}</p></div>
 {awards.isError&&<p role="alert">{awards.error.message}</p>}{awards.data?.map(a=><div key={a.id} className="badge-award-row"><span className="break-all">{people.data?.members.find(m=>m.id===a.user_id)?.username??a.user_id}<small className="block muted-note">{a.evidence}</small></span><Button variant="outline" size="sm" disabled={!valid||change.isPending} onClick={()=>change.mutate({id:a.user_id,revoke:true})}><Ban/>{en?"Revoke":"Thu hồi"}</Button></div>)}
 </div>;
}
