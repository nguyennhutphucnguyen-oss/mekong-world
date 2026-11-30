import { createFileRoute,Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Plus,MapPin,CalendarDays,Users,Pencil,Trash2,Compass } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription } from "@/components/ui/dialog";
import { useMekong } from "@/components/mekong/context";
import { JourneyEditor } from "@/components/mekong/journey-editor";
import { TravelCare } from "@/components/mekong/travel-care";
import { JourneySafetyBrief } from "@/components/mekong/safety-alerts";
import { AdminPagination } from "@/components/mekong/admin-pagination";
import { getMyJourneys,deleteMyJourney,getJourneyPlaces } from "@/lib/mekong/journey.functions";
import { tripDays,type Journey } from "@/lib/mekong/journey";
import { travelReferencesQuery } from "@/lib/mekong/journey.queries";
import { pageHead } from "@/lib/mekong/content";
const searchSchema=z.object({place:z.uuid().optional(),country:z.string().regex(/^[A-Z]{2}$/).optional()});
export const Route=createFileRoute("/journey")({validateSearch:searchSchema,head:()=>pageHead("My Trip & Smart Journey","Plan private international journeys with selected destinations, real sourced estimates, discreet Travel Care and official local transport links."),loader:({context})=>context.queryClient.ensureQueryData(travelReferencesQuery()),component:Journeys});
function Journeys() {
  const {user,language,ready}=useMekong(),en=language==="en";const search=Route.useSearch();const navigate=Route.useNavigate();
  const [page,setPage]=useState(0),[creating,setCreating]=useState(!!search.place||!!search.country),[editing,setEditing]=useState<Journey|null>(null),[deleting,setDeleting]=useState<Journey|null>(null),[busy,setBusy]=useState(false);
  const get=useServerFn(getMyJourneys),remove=useServerFn(deleteMyJourney),places=useServerFn(getJourneyPlaces);
  const trips=useQuery({queryKey:["private","journeys",user?.id,page],queryFn:()=>get({data:{page}}),enabled:!!user});
  const initial=useQuery({queryKey:["journey-initial-place",search.place],queryFn:()=>places({data:search.place?[search.place]:[]}),enabled:!!search.place});
  async function deleteTrip() {if(!deleting)return;setBusy(true);try{await remove({data:{id:deleting.id??"",revision:deleting.revision}});setDeleting(null);await trips.refetch();toast.success(en?"Trip deleted":"Đã xóa chuyến đi");}catch(e){toast.error(e instanceof Error?e.message:"Trip could not be deleted");}finally{setBusy(false);}}
  return <div className="page-width journey-page"><header className="page-heading"><div className="global-explore-heading"><div><p className="section-eyebrow">MEKONG WORLD · YOUR PASSPORT</p><h1>{en?"My Trip":"Chuyến đi của tôi"}</h1><p>{en?"Your places. Your pace. Your next journey.":"Điểm đến của bạn. Nhịp điệu của bạn. Hành trình tiếp theo."}</p></div><div className="flex flex-wrap gap-2"><TravelCare/><Button asChild variant="outline"><Link to="/explore"><Compass/>{en?"Explore":"Khám phá"}</Link></Button>{user&&!creating&&!editing&&<Button onClick={()=>setCreating(true)}><Plus/>{en?"New trip":"Chuyến đi mới"}</Button>}</div></div></header>
  <JourneySafetyBrief/>
  {!ready?<p aria-busy="true">{en?"Loading…":"Đang tải…"}</p>:!user?<section className="py-8"><h2>{en?"Keep your journey private":"Giữ hành trình riêng tư"}</h2><Button asChild className="mt-4"><Link to="/auth">{en?"Sign in to plan your trip":"Đăng nhập để lên kế hoạch"}</Link></Button></section>:trips.isError?<div role="alert"><p>{trips.error.message}</p><Button variant="outline" onClick={()=>void trips.refetch()}>{en?"Retry":"Thử lại"}</Button></div>:creating||editing?<JourneyEditor key={editing?.id??search.place??search.country??"new"} journey={editing} initialCountry={search.country??null} initialPlace={initial.data?.find(p=>!p.is_demo)??null} onSaved={()=>{setCreating(false);setEditing(null);void navigate({search:{}});void trips.refetch();}} onCancel={()=>{setCreating(false);setEditing(null);void navigate({search:{}});}}/>:trips.isPending?<p aria-busy="true">{en?"Loading trips…":"Đang tải chuyến đi…"}</p>:<section className="journey-list">{trips.data?.rows.length?trips.data.rows.map(j=><article className="journey-list-item" key={j.id}><span className="journey-list-symbol"><MapPin/></span><div><h2>{j.title}</h2><p><CalendarDays size={14}/>{j.start_date} → {j.end_date} · {tripDays(j.start_date,j.end_date)} {en?"days":"ngày"}</p><small><Users size={13}/>{j.travelers} {en?"travelers":"người"} · {j.stops.length+j.activities.length} {en?"plans":"hoạt động"}</small></div><div className="flex gap-1"><Button variant="outline" size="icon" aria-label={`Edit ${j.title}`} onClick={()=>setEditing(j)}><Pencil/></Button><Button variant="ghost" size="icon" aria-label={`Delete ${j.title}`} onClick={()=>setDeleting(j)}><Trash2/></Button></div></article>):<div className="journey-empty"><Compass size={40}/><h2>{en?"A journey starts with a place":"Hành trình bắt đầu từ một điểm đến"}</h2><Button variant="outline" onClick={()=>setCreating(true)}><Plus/>{en?"Create my first trip":"Tạo chuyến đi đầu tiên"}</Button></div>}<AdminPagination page={page} total={trips.data?.total??0} pageSize={20} onPage={setPage} pending={trips.isFetching}/></section>}
  <Dialog open={!!deleting} onOpenChange={v=>{if(!v)setDeleting(null);}}><DialogContent><DialogHeader><DialogTitle>{en?"Delete this trip?":"Xóa chuyến đi này?"}</DialogTitle><DialogDescription>{deleting?.title}</DialogDescription></DialogHeader><p>{en?"Only your saved itinerary will be removed. Places, reviews and Passport history remain unchanged.":"Chỉ xóa hành trình đã lưu. Địa điểm, đánh giá và Hộ chiếu vẫn giữ nguyên."}</p><Button variant="destructive" disabled={busy} onClick={()=>void deleteTrip()}><Trash2/>{en?"Delete trip":"Xóa chuyến đi"}</Button></DialogContent></Dialog>
  </div>;
}