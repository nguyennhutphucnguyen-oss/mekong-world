import { createFileRoute } from "@tanstack/react-router";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { POLICY_GROUPS,POLICY_VERSION,POLICY_DATE } from "@/lib/mekong/policies";
import { acknowledgePolicy,getMyPolicyAcknowledgements } from "@/lib/mekong/policy.functions";
import { pageHead } from "@/lib/mekong/content";
export const Route=createFileRoute("/policies")({validateSearch:z.object({group:z.string().optional()}),head:()=>pageHead("Mekong Policies & Transparency","Dated draft policies, privacy and media reuse choices, reward rules, copyright requests and appeals."),component:Policies});
function Policies(){
 const {language,user}=useMekong(),en=language==="en",client=useQueryClient(),ack=useServerFn(acknowledgePolicy),get=useServerFn(getMyPolicyAcknowledgements);
 const history=useQuery({queryKey:["private","policy-history",user?.id],queryFn:()=>get(),enabled:!!user,retry:false});
 const mutation=useMutation({mutationFn:()=>ack({data:POLICY_VERSION}),onSuccess:()=>{void client.invalidateQueries({queryKey:["private","policy-history"]});toast.success(en?"Acknowledgement saved":"Đã lưu xác nhận");},onError:e=>toast.error(e.message)});
 return <div className="page-width py-10 max-w-4xl"><header className="mb-8"><p className="section-eyebrow">MEKONG WORLD</p><h1 className="text-3xl">{en?"Policies & transparency":"Chính sách & minh bạch"}</h1><p className="text-sm text-muted-foreground mt-3">{POLICY_VERSION} · {en?"Draft effective date":"Ngày hiệu lực bản nháp"}: {POLICY_DATE}</p><p className="mt-4">{en?"Legal draft, not reviewed legal advice or a compliance certification. Operator legal entity, address, jurisdiction, complete retention schedule and 28 further policy translations remain unconfirmed.":"Bản nháp pháp lý, không phải tư vấn hoặc chứng nhận tuân thủ. Pháp nhân, địa chỉ, thẩm quyền, lịch giữ dữ liệu đầy đủ và 28 bản dịch chính sách còn chưa xác nhận."}</p></header>
 <nav className="flex flex-wrap gap-x-4 gap-y-3 border-y border-border py-4 mb-8" aria-label="Policy groups">{POLICY_GROUPS.map(p=><a key={p.id} href={`#${p.id}`} className="text-sm text-primary underline">{en?p.en:p.vi}</a>)}</nav>
 {POLICY_GROUPS.map(p=><section id={p.id} key={p.id} className="py-6 border-b border-border scroll-mt-24"><h2 className="text-xl mb-3">{en?p.en:p.vi}</h2><p className="leading-7">{p.body[en?0:1]}</p></section>)}
 <section className="py-6"><h2 className="text-xl mb-3">{en?"Contact & change history":"Liên hệ & lịch sử"}</h2><p>William Nguyen (Phúc Nguyên Nguyễn Nhựt) · <a href="mailto:nguyennhutphucnguyen@gmail.com" className="underline text-primary">nguyennhutphucnguyen@gmail.com</a></p><p className="text-sm text-muted-foreground mt-3">{POLICY_DATE} · {en?"Initial consolidated draft: 13 policy groups; no earlier acceptance is inferred.":"Bản nháp hợp nhất đầu tiên: 13 nhóm; không suy diễn xác nhận trước đây."}</p>
 {user&&<div className="mt-4">{history.data?.some(h=>h.version===POLICY_VERSION)?<p className="text-sm text-primary">{en?"You acknowledged this version":"Bạn đã xác nhận phiên bản này"}</p>:<Button variant="outline" disabled={mutation.isPending||history.isPending||history.isError} onClick={()=>mutation.mutate()}>{en?"Acknowledge this draft update":"Xác nhận đã đọc cập nhật bản nháp"}</Button>}<p className="text-xs text-muted-foreground mt-2">{en?"Acknowledges receiving this draft; it does not certify legal review or activate payments.":"Xác nhận đã nhận bản nháp; không chứng nhận rà soát pháp lý hoặc bật thanh toán."}</p>{history.data?.map(h=><p key={h.version} className="text-xs mt-2">{h.version} · {new Date(h.acknowledged_at).toLocaleString(language)}</p>)}</div>}</section></div>;
}