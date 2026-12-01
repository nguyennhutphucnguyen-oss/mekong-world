import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
import { POLICY_GROUPS as OLD_GROUPS, POLICY_VERSION as OLD_VERSION } from "@/lib/mekong/policies-history";
import { POLICY_GROUPS as PREVIOUS_GROUPS, POLICY_VERSION as PREVIOUS_VERSION } from "@/lib/mekong/policies-2026-11-30";
export const Route=createFileRoute("/policies")({validateSearch:z.object({section:z.enum(["privacy","terms","guidelines"]).optional(),group:z.string().optional(),version:z.string().optional()}),head:()=>pageHead("MEKONG WORLD Legal & Policies","Privacy policy, terms of use, community guidelines and data transparency for MEKONG WORLD."),component:Policies});
function Policies(){
 const uiCopy = useUiCopy();

 const search=Route.useSearch(),navigate=Route.useNavigate(); const previous=search.version===PREVIOUS_VERSION; const archived=search.version===OLD_VERSION||previous; const groups=previous?PREVIOUS_GROUPS:archived?OLD_GROUPS:POLICY_GROUPS;
 const sections = [
  {id:"privacy" as const,en:uiCopy.u_47c69b0098,vi:uiCopy.u_47c69b0098,ids:["privacy","accounts","ai"]},
  {id:"terms" as const,en:uiCopy.u_26fd803275,vi:uiCopy.u_26fd803275,ids:["terms","business","rewards","anti-fraud","travel","advertising"]},
  {id:"guidelines" as const,en:uiCopy.u_93821ebf59,vi:uiCopy.u_93821ebf59,ids:["community","reviews","copyright","appeals"]},
 ];
 const active=sections.find(s=>s.id===search.section) ?? sections.find(s=>s.ids.includes(search.group??"")) ?? sections[0];
 const {language,user}=useMekong(),en=language==="en",client=useQueryClient(),ack=useServerFn(acknowledgePolicy),get=useServerFn(getMyPolicyAcknowledgements);
 const history=useQuery({queryKey:["private","policy-history",user?.id],queryFn:()=>get(),enabled:!!user,retry:false});
 const mutation=useMutation({mutationFn:()=>ack({data:POLICY_VERSION}),onSuccess:()=>{void client.invalidateQueries({queryKey:["private","policy-history"]});toast.success(en?uiCopy.u_4cc2d09ec5:uiCopy.u_4cc2d09ec5);},onError:e=>toast.error(e.message)});
 if (!active) return null;
 return <div className="page-width py-10 max-w-4xl"><header className="mb-8"><p className="section-eyebrow">{uiCopy.u_ad6016449d}</p><h1 className="text-3xl">{en?uiCopy.u_3e9a03bcba:uiCopy.u_3e9a03bcba}</h1><p className="text-sm text-muted-foreground mt-3">{previous?PREVIOUS_VERSION:archived?OLD_VERSION:POLICY_VERSION} · {en?uiCopy.u_346f9824ee:uiCopy.u_346f9824ee}: {archived?"2026-11-30":POLICY_DATE}</p><p className="mt-4">{en?uiCopy.u_cf7dd20ce0:uiCopy.u_cf7dd20ce0}</p></header>
 <nav className="legal-tabs" role="tablist" aria-label={en?uiCopy.u_3e9a03bcba:uiCopy.u_3e9a03bcba}>{sections.map(s=><Button key={s.id} id={`legal-tab-${s.id}`} role="tab" aria-selected={active.id===s.id} aria-controls={`legal-panel-${s.id}`} variant={active.id===s.id?"secondary":"ghost"} onClick={()=>void navigate({search:{...(search.version?{version:search.version}:{}),section:s.id}})}>{en?s.en:s.vi}</Button>)}</nav>
 <section role="tabpanel" id={`legal-panel-${active.id}`} aria-labelledby={`legal-tab-${active.id}`}>
 {groups.filter(p=>active.ids.includes(p.id)).map(p=>p.id==="ai"?<section id="ai" key={p.id} className="py-4 border-b border-border"><h2 className="font-semibold">{en?uiCopy.u_8b6b51f359:uiCopy.u_8b6b51f359}</h2><p className="leading-7 mt-3 text-sm">{p.body[en?0:1]}</p></section>:<details id={p.id} key={p.id} open={search.group===p.id||p.id===active.ids[0]} className="py-4 border-b border-border scroll-mt-24"><summary className="cursor-pointer font-semibold">{en?p.en:p.vi}</summary><p className="leading-7 mt-3 text-sm">{p.body[en?0:1]}</p></details>)}
 </section>
 <section className="py-6"><h2 className="text-xl mb-3">{en?uiCopy.u_519f941ecf:uiCopy.u_519f941ecf}</h2><p>{uiCopy.u_b75c293d45}<a href="mailto:nguyennhutphucnguyen@gmail.com" className="underline text-primary">{uiCopy.u_2832aac753}</a></p><p className="text-sm text-muted-foreground mt-3">{POLICY_DATE} · {archived?(en?uiCopy.u_18f0273fc3:uiCopy.u_18f0273fc3):(en?uiCopy.u_c3e1c564a9:uiCopy.u_c3e1c564a9)}</p>
 <p className="mt-3 text-sm"><a className="text-primary underline" href={`/policies?version=${PREVIOUS_VERSION}`}>{PREVIOUS_VERSION}</a> · <a className="text-primary underline" href={`/policies?version=${OLD_VERSION}`}>{OLD_VERSION}</a></p>
 {user&&!archived&&<div className="mt-4">{history.data?.some(h=>h.version===POLICY_VERSION)?<p className="text-sm text-primary">{en?uiCopy.u_4fe117b7b6:uiCopy.u_4fe117b7b6}</p>:<Button variant="outline" disabled={mutation.isPending||history.isPending||history.isError} onClick={()=>mutation.mutate()}>{en?uiCopy.u_78513c9771:uiCopy.u_78513c9771}</Button>}<p className="text-xs text-muted-foreground mt-2">{en?uiCopy.u_2fe9eacc33:uiCopy.u_2fe9eacc33}</p>{history.data?.map(h=><p key={h.version} className="text-xs mt-2">{h.version} · {new Date(h.acknowledged_at).toLocaleString(uiCopy.locale)}</p>)}</div>}</section></div>;
}