import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { createFileRoute,Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus,MapPin,ArrowUpRight,Pencil,ChartNoAxesCombined } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { ConnectPlaceEditor } from "@/components/mekong/connect-place-editor";
import { BusinessWizard } from "@/components/mekong/business-wizard";
import { WIZARD_COPY } from "@/lib/mekong/merchant-copy";
import { getMyConnectPlaces } from "@/lib/mekong/global-places.functions";
import { countryName } from "@/lib/mekong/countries";
import { pageHead } from "@/lib/mekong/content";
export const Route=createFileRoute("/connect")({head:()=>pageHead(UI_COPY.vi.u_1bfdb343d1,"Add genuine places and register businesses worldwide, with secure ownership claims and multilingual profiles."),validateSearch:(s:Record<string,unknown>):{category?:string;edit?:string;view?:string}=>({...(typeof s["category"]==="string"&&/^[a-z-]{1,40}$/.test(s["category"])?{category:s["category"]}:{}),...(typeof s["edit"]==="string"&&/^[0-9a-f-]{36}$/.test(s["edit"])?{edit:s["edit"]}:{}),...(typeof s["view"]==="string"&&/^(details|catalog|payments|agent|quotes)$/.test(s["view"])?{view:s["view"]}:{})}),component:Connect});
function Connect(){
 const uiCopy = useUiCopy();

 const {user,ready,language}=useMekong(),en=language==="en";const {category,edit,view}=Route.useSearch();const [editing,setEditing]=useState<string|null>(edit??null),[creating,setCreating]=useState(!!category);const get=useServerFn(getMyConnectPlaces);
 const q=useQuery({queryKey:["private","connect-places",user?.id],queryFn:()=>get(),enabled:!!user});
 if(!ready)return <p className="page-width py-12">{en?uiCopy.u_577a1d5910:uiCopy.u_577a1d5910}</p>;
 if(!user)return <div className="page-width py-12"><h1 className="section-title">{uiCopy.u_1bfdb343d1}</h1><Button asChild className="mt-5"><Link to="/auth">{en?uiCopy.u_9fa7a6ec95:uiCopy.u_9fa7a6ec95}</Link></Button></div>;
 const selected=q.data?.find(p=>p.id===editing)??null;
 const w=WIZARD_COPY[language],manage=!!selected&&!!view&&/^(catalog|payments|agent|quotes)$/.test(view);
 const done=()=>{setCreating(false);setEditing(null);void q.refetch();};
 if(creating&&!selected||selected&&selected.is_business&&!manage)return <div className="page-width connect-page"><BusinessWizard key={selected?.id??"new"} place={selected} onDone={done}/></div>;
 return <div className="page-width connect-page"><header className="page-heading"><h1>{w.register}</h1><div className="flex flex-wrap gap-3 mt-4"><Button asChild variant="outline"><Link to="/explore"><MapPin/>{en?uiCopy.u_bd3c6c5f4b:uiCopy.u_bd3c6c5f4b}</Link></Button>{!creating&&!editing&&<Button onClick={()=>setCreating(true)}><Plus/>{en?uiCopy.u_8cc468c207:uiCopy.u_8cc468c207}</Button>}</div></header>{q.isError&&<p role="alert">{q.error.message}</p>}{creating||selected?<ConnectPlaceEditor key={selected?.id??"new"} place={selected} {...(view&&selected?{initialView:view}:{})} {...(category&&!selected?{initialCategory:category}:{})} onDone={()=>{setCreating(false);setEditing(null);void q.refetch();}}/>:<section className="connect-list"><h2 className="section-title">{en?uiCopy.u_448970fe7d:uiCopy.u_448970fe7d}</h2>{q.isPending?<p>{en?uiCopy.u_577a1d5910:uiCopy.u_577a1d5910}</p>:!q.data?.length?<p className="muted-note py-8">{en?uiCopy.u_6af9fd919e:uiCopy.u_6af9fd919e}</p>:q.data.map(p=><article className="admin-row" key={p.id}><div><strong>{p.name}</strong><p>{p.city} · {countryName(p.country_code,language)}</p><span className="status-pill">{p.is_published?(en?uiCopy.u_cde252312d:uiCopy.u_cde252312d):p.listing_decision}</span>{p.listing_reason&&<p className="muted-note mt-2">{p.listing_reason}</p>}</div><div className="flex gap-2">{p.owner_id===user.id&&p.verified&&p.is_business&&<Button asChild variant="outline" size="icon"><Link to="/insights/$id" params={{id:p.id}} aria-label={`Business insights for ${p.name}`}><ChartNoAxesCombined/></Link></Button>}{(p.owner_id===user.id&&p.verified||p.contributor_id===user.id&&!p.owner_id&&!p.verified)&&<Button variant="outline" size="icon" aria-label={`${en?uiCopy.u_0963749f2c:uiCopy.u_0963749f2c} ${p.name}`} onClick={()=>setEditing(p.id)}><Pencil/></Button>}{p.is_published&&<Button asChild variant="outline" size="icon"><Link to="/places/$id" params={{id:p.id}} aria-label={`${en?"View":"Xem"} ${p.name}`}><ArrowUpRight/></Link></Button>}</div></article>)}</section>}</div>;
}