import { createFileRoute,Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus,MapPin,ArrowUpRight,Pencil,ChartNoAxesCombined } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "@/components/mekong/context";
import { ConnectPlaceEditor } from "@/components/mekong/connect-place-editor";
import { getMyConnectPlaces } from "@/lib/mekong/global-places.functions";
import { countryName } from "@/lib/mekong/countries";
import { pageHead } from "@/lib/mekong/content";
export const Route=createFileRoute("/connect")({head:()=>pageHead("Mekong Connect","Add genuine places and register businesses worldwide, with secure ownership claims and multilingual profiles."),component:Connect});
function Connect(){
 const {user,ready,language}=useMekong(),en=language==="en";const [editing,setEditing]=useState<string|null>(null),[creating,setCreating]=useState(false);const get=useServerFn(getMyConnectPlaces);
 const q=useQuery({queryKey:["private","connect-places",user?.id],queryFn:()=>get(),enabled:!!user});
 if(!ready)return <p className="page-width py-12">{en?"Loading…":"Đang tải…"}</p>;
 if(!user)return <div className="page-width py-12"><h1 className="section-title">Mekong Connect</h1><Button asChild className="mt-5"><Link to="/auth">{en?"Sign in to add a place":"Đăng nhập để thêm địa điểm"}</Link></Button></div>;
 const selected=q.data?.find(p=>p.id===editing)??null;
 return <div className="page-width connect-page"><header className="page-heading"><p className="section-eyebrow">LOCAL STORIES. GLOBAL CONNECTIONS.</p><h1>Mekong Connect</h1><div className="flex flex-wrap gap-3 mt-4"><Button asChild variant="outline"><Link to="/explore"><MapPin/>{en?"Explore worldwide":"Khám phá toàn cầu"}</Link></Button>{!creating&&!editing&&<Button onClick={()=>setCreating(true)}><Plus/>{en?"Add place / register business":"Thêm địa điểm / doanh nghiệp"}</Button>}</div></header>{q.isError&&<p role="alert">{q.error.message}</p>}{creating||selected?<ConnectPlaceEditor key={selected?.id??"new"} place={selected} onDone={()=>{setCreating(false);setEditing(null);void q.refetch();}}/>:<section className="connect-list"><h2 className="section-title">{en?"My places & businesses":"Địa điểm & doanh nghiệp của tôi"}</h2>{q.isPending?<p>{en?"Loading…":"Đang tải…"}</p>:!q.data?.length?<p className="muted-note py-8">{en?"No contributed or claimed places yet.":"Chưa có địa điểm đóng góp hoặc sở hữu."}</p>:q.data.map(p=><article className="admin-row" key={p.id}><div><strong>{p.name}</strong><p>{p.city} · {countryName(p.country_code,language)}</p><span className="status-pill">{p.is_published?(en?"Published":"Công khai"):p.listing_decision}</span>{p.listing_reason&&<p className="muted-note mt-2">{p.listing_reason}</p>}</div><div className="flex gap-2">{p.owner_id===user.id&&p.verified&&p.is_business&&<Button asChild variant="outline" size="icon"><Link to="/insights/$id" params={{id:p.id}} aria-label={`Business insights for ${p.name}`}><ChartNoAxesCombined/></Link></Button>}{(p.owner_id===user.id&&p.verified||p.contributor_id===user.id&&!p.owner_id&&!p.verified)&&<Button variant="outline" size="icon" aria-label={`${en?"Edit":"Sửa"} ${p.name}`} onClick={()=>setEditing(p.id)}><Pencil/></Button>}{p.is_published&&<Button asChild variant="outline" size="icon"><Link to="/places/$id" params={{id:p.id}} aria-label={`${en?"View":"Xem"} ${p.name}`}><ArrowUpRight/></Link></Button>}</div></article>)}</section>}</div>;
}