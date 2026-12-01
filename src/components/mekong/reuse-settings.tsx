import { useState } from "react";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Globe, MessageCircle, Download, Compass, AtSign, Ban, ChevronRight, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getContentPrivacy,saveContentPrivacy,getBlockedMembers,setMemberBlocked } from "@/lib/mekong/content-privacy.functions";
import type { ContentPrivacy } from "@/lib/mekong/content-privacy";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { useMekong } from "./context";
const fields=[
 {key:"audience",icon:Globe,vi:"Ai có thể xem bài viết của bạn?",en:"Who can see your posts?",options:[["public","Công khai","Public"],["followers","Người theo dõi","Followers"],["only_me","Chỉ mình tôi","Only me"]]},
 {key:"comments_policy",icon:MessageCircle,vi:"Ai có thể bình luận?",en:"Who can comment?",options:[["everyone","Mọi người","Everyone"],["followers","Người theo dõi","Followers"],["off","Tắt bình luận","Comments off"]]},
 {key:"sharing_policy",icon:Download,vi:"Ai có thể chia sẻ / tải ảnh của bạn?",en:"Who can share / download your photos?",options:[["everyone","Mọi người","Everyone"],["followers","Người theo dõi","Followers"],["nobody","Không ai","Nobody"]]},
 {key:"tagging_policy",icon:AtSign,vi:"Gắn thẻ & nhắc tên",en:"Tags & mentions",options:[["everyone","Mọi người","Everyone"],["followers","Người theo dõi","Followers"],["nobody","Không ai","Nobody"]]}
] as const;
export function ReuseSettings(){
 const {language,user}=useMekong(),en=language==="en",get=useServerFn(getContentPrivacy),save=useServerFn(saveContentPrivacy),client=useQueryClient(),blocksFn=useServerFn(getBlockedMembers),blockFn=useServerFn(setMemberBlocked);
 const [sheet,setSheet]=useState<string|null>(null);
 const q=useQuery({queryKey:["private","content-privacy",user?.id],queryFn:()=>get(),retry:false});
 const blocks=useQuery({queryKey:["private","blocked-members",user?.id],queryFn:()=>blocksFn(),enabled:sheet==="blocks",retry:false});
 const m=useMutation({mutationFn:(data:ContentPrivacy)=>save({data}),onSuccess:()=>{void client.invalidateQueries({queryKey:["private","content-privacy"]});setSheet(null);toast.success(en?"Privacy saved":"Đã lưu quyền riêng tư");},onError:e=>toast.error(e.message)});
 const unblock=useMutation({mutationFn:(id:string)=>blockFn({data:{id,blocked:false}}),onSuccess:()=>{void client.invalidateQueries({queryKey:["private","blocked-members"]});refreshMomentQueries(client);},onError:e=>toast.error(e.message)});
 if(!q.data)return <p role={q.isError?"alert":"status"}>{q.isError?(en?"Privacy settings unavailable":"Chưa tải được quyền riêng tư"):"…"}</p>;
 const current=fields.find(f=>f.key===sheet);
 const row=(f:typeof fields[number])=><Button key={f.key} type="button" variant="ghost" className="privacy-setting-row" onClick={()=>setSheet(f.key)}><f.icon/><span><strong>{en?f.en:f.vi}</strong><small>{f.options.find(o=>o[0]===q.data?.[f.key])?.[en?2:1]}</small></span><ChevronRight/></Button>;
 return <section><h2 className="text-lg font-semibold mb-4">{en?"Content privacy":"Quyền riêng tư nội dung"}</h2><div className="divide-y divide-border">
 {fields.slice(0,3).map(row)}
 <label className="privacy-setting-row"><Compass/><span><strong>{en?"Show posts in Flow & Explore":"Hiển thị bài viết trong Flow & Khám phá"}</strong></span><Switch checked={q.data.discoverable} disabled={m.isPending} onCheckedChange={discoverable=>q.data&&m.mutate({...q.data,discoverable})}/></label>
 {fields.slice(3).map(row)}<Button variant="ghost" className="privacy-setting-row" onClick={()=>setSheet("blocks")}><Ban/><span><strong>{en?"Blocked members":"Người bị chặn"}</strong></span><ChevronRight/></Button>
 </div><p className="text-sm text-muted-foreground mt-4">{en?"Changes apply to new posts; existing posts keep their current settings.":"Thay đổi áp dụng cho bài đăng mới; bài cũ giữ cài đặt hiện tại."}</p>
 <Sheet open={sheet!==null} onOpenChange={open=>{if(!open)setSheet(null);}}><SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto"><SheetHeader><SheetTitle>{current?(en?current.en:current.vi):(en?"Blocked members":"Người bị chặn")}</SheetTitle></SheetHeader>
 {current?<div role="radiogroup" className="grid mt-4">{current.options.map(([value,vi,label])=><Button key={value} role="radio" aria-checked={q.data?.[current.key]===value} variant="ghost" className="min-h-12 justify-start" disabled={m.isPending} onClick={()=>q.data&&m.mutate({...q.data,[current.key]:value})}>{en?label:vi}{q.data?.[current.key]===value&&<Check className="ml-auto text-primary"/>}</Button>)}</div>:<div className="grid mt-4 gap-3">{blocks.isPending?<p role="status">…</p>:blocks.isError?<p role="alert">{blocks.error.message}</p>:blocks.data?.length?blocks.data.map(b=><div key={b.blocked_id} className="flex items-center justify-between gap-3"><span>{b.profiles?.username??b.profiles?.handle??(en?"Member":"Thành viên")}</span><Button variant="outline" disabled={unblock.isPending} onClick={()=>unblock.mutate(b.blocked_id)}>{en?"Unblock":"Bỏ chặn"}</Button></div>):<p className="text-muted-foreground">{en?"No blocked members":"Chưa chặn thành viên nào"}</p>}</div>}
 </SheetContent></Sheet></section>;
}
