import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
import { SmartJourney, AiPlanResult } from "@/components/mekong/smart-journey";
import { JourneyCollections } from "@/components/mekong/journey-collections";
import { discoveryQuery } from "@/lib/mekong/queries";
import { TravelCare } from "@/components/mekong/travel-care";
import { AdminPagination } from "@/components/mekong/admin-pagination";
import { getMyJourneys,deleteMyJourney,getJourneyPlaces } from "@/lib/mekong/journey.functions";
import { tripDays,type Journey } from "@/lib/mekong/journey";
import { travelReferencesQuery } from "@/lib/mekong/journey.queries";
import { pageHead } from "@/lib/mekong/content";
const searchSchema=z.object({view:z.enum(["quotes","saved","favorites"]).optional(),place:z.uuid().optional(),country:z.string().regex(/^[A-Z]{2}$/).optional()});
export const Route=createFileRoute("/journey")({validateSearch:searchSchema,head:()=>pageHead("My Trip & Smart Journey","Plan private international journeys with selected destinations, real sourced estimates, discreet Travel Care and official local transport links."),loader:async({context})=>{await Promise.all([context.queryClient.ensureQueryData(travelReferencesQuery()),context.queryClient.ensureQueryData(discoveryQuery)]);},component:Journeys});
function Journeys() {
 const uiCopy = useUiCopy();

  const {user,language,ready}=useMekong(),en=language==="en";const search=Route.useSearch();const navigate=Route.useNavigate();
  const [page,setPage]=useState(0),[creating,setCreating]=useState(!!search.place||!!search.country),[editing,setEditing]=useState<Journey|null>(null),[deleting,setDeleting]=useState<Journey|null>(null),[busy,setBusy]=useState(false),[viewing,setViewing]=useState<Journey|null>(null);
  const get=useServerFn(getMyJourneys),remove=useServerFn(deleteMyJourney),places=useServerFn(getJourneyPlaces);
  const trips=useQuery({queryKey:["private","journeys",user?.id,page],queryFn:()=>get({data:{page}}),enabled:!!user});
  const initial=useQuery({queryKey:["journey-initial-place",search.place],queryFn:()=>places({data:search.place?[search.place]:[]}),enabled:!!search.place});
  async function deleteTrip() {if(!deleting)return;setBusy(true);try{await remove({data:{id:deleting.id??"",revision:deleting.revision}});setDeleting(null);await trips.refetch();toast.success(en?uiCopy.u_f9c2d8dad8:uiCopy.u_f9c2d8dad8);}catch(e){toast.error(e instanceof Error?e.message:"Trip could not be deleted");}finally{setBusy(false);}}
  return <div className="page-width journey-page"><header className="page-heading"><div className="global-explore-heading"><div><p className="section-eyebrow">{uiCopy.u_7ad3d90b3f}</p><h1>{en?uiCopy.u_3db9ee71af:uiCopy.u_3db9ee71af}</h1><p>{en?uiCopy.u_1894778210:uiCopy.u_1894778210}</p></div><div className="flex flex-wrap gap-2"><TravelCare/><Button asChild variant="outline"><Link to="/explore"><Compass/>{en?uiCopy.u_2dcfd93c9b:uiCopy.u_2dcfd93c9b}</Link></Button>{user&&!creating&&!editing&&!viewing&&<Button onClick={()=>setCreating(true)}><Plus/>{en?uiCopy.u_ab38c564dc:uiCopy.u_ab38c564dc}</Button>}</div></div></header>
  {!ready?<p aria-busy="true">{en?uiCopy.u_577a1d5910:uiCopy.u_577a1d5910}</p>:!user&&!(creating&&!search.place)?<section className="py-8"><h2>{en?uiCopy.u_d435cb76f0:uiCopy.u_d435cb76f0}</h2><Button asChild className="mt-4"><Link to="/auth">{en?uiCopy.u_c52629bfed:uiCopy.u_c52629bfed}</Link></Button></section>:user&&trips.isError?<div role="alert"><p>{trips.error.message}</p><Button variant="outline" onClick={()=>void trips.refetch()}>{en?uiCopy.u_e353f2f3d3:uiCopy.u_e353f2f3d3}</Button></div>:viewing?.ai_plan&&!editing?<div className="mx-auto grid w-full max-w-xl gap-3"><Button variant="ghost" className="justify-self-start" onClick={()=>setViewing(null)}>← {en?uiCopy.u_3db9ee71af:uiCopy.u_3db9ee71af}</Button><AiPlanResult stored={viewing.ai_plan} onEdit={()=>{setEditing(viewing);setViewing(null);}}/></div>:creating&&!search.place&&!editing?<SmartJourney key={search.country??"new"} initialCountry={search.country??null} onSaved={()=>{setCreating(false);void navigate({search:{}});void trips.refetch();}}/>:creating||editing?<JourneyEditor key={editing?.id??search.place??search.country??"new"} journey={editing} initialCountry={search.country??null} initialPlace={initial.data?.find(p=>!p.is_demo)??null} onSaved={()=>{setCreating(false);setEditing(null);void navigate({search:{}});void trips.refetch();}} onCancel={()=>{setCreating(false);setEditing(null);void navigate({search:{}});}}/>:trips.isPending?<p aria-busy="true">{en?uiCopy.u_590f02c365:uiCopy.u_590f02c365}</p>:<section className="journey-list">{trips.data?.rows.length?trips.data.rows.map(j=><article className="journey-list-item" key={j.id}><span className="journey-list-symbol"><MapPin/></span><div role={j.ai_plan?"button":undefined} tabIndex={j.ai_plan?0:undefined} className={j.ai_plan?"cursor-pointer":undefined} onClick={j.ai_plan?()=>setViewing(j):undefined}><h2>{j.title}{j.ai_plan&&<span className="ml-2 rounded-full bg-primary px-2 py-0.5 align-middle text-xs font-semibold text-primary-foreground">{uiCopy.u_560040c54a}</span>}</h2><p><CalendarDays size={14}/>{j.start_date} → {j.end_date} · {tripDays(j.start_date,j.end_date)} {en?uiCopy.u_8ccdd04078:uiCopy.u_8ccdd04078}</p><small><Users size={13}/>{j.travelers} {en?uiCopy.u_0021a30f3e:uiCopy.u_0021a30f3e} · {j.stops.length+j.activities.length} {en?uiCopy.u_de2ceee312:uiCopy.u_de2ceee312}</small></div><div className="flex gap-1"><Button variant="outline" size="icon" aria-label={`Edit ${j.title}`} onClick={()=>setEditing(j)}><Pencil/></Button><Button variant="ghost" size="icon" aria-label={`Delete ${j.title}`} onClick={()=>setDeleting(j)}><Trash2/></Button></div></article>):<div className="journey-empty"><Compass size={40}/><h2>{en?uiCopy.u_b7e5690b7c:uiCopy.u_b7e5690b7c}</h2><Button variant="outline" onClick={()=>setCreating(true)}><Plus/>{en?uiCopy.u_f51302c53b:uiCopy.u_f51302c53b}</Button></div>}<AdminPagination page={page} total={trips.data?.total??0} pageSize={20} onPage={setPage} pending={trips.isFetching}/></section>}
  {user && <JourneyCollections view={search.view} onView={view => {const {view: previous, ...rest} = search; void navigate({search: {...rest, ...(view ? {view} : {})}});}}/>}
  <Dialog open={!!deleting} onOpenChange={v=>{if(!v)setDeleting(null);}}><DialogContent><DialogHeader><DialogTitle>{en?uiCopy.u_67f66cf44a:uiCopy.u_67f66cf44a}</DialogTitle><DialogDescription>{deleting?.title}</DialogDescription></DialogHeader><p>{en?uiCopy.u_c22e491c49:uiCopy.u_c22e491c49}</p><Button variant="destructive" disabled={busy} onClick={()=>void deleteTrip()}><Trash2/>{en?uiCopy.u_4eb23a44ca:uiCopy.u_4eb23a44ca}</Button></DialogContent></Dialog>
  </div>;
}