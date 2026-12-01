import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { HeartPulse,MapPin,Phone,ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription } from "@/components/ui/dialog";
import { travelReferencesQuery } from "@/lib/mekong/journey.queries";
import { getNearbyTravelCare } from "@/lib/mekong/journey.functions";
import { distanceKm } from "@/lib/mekong/global-places";
import { mapsDirections,verifiedHotline } from "@/lib/mekong/journey";
import { useActualLocation } from "./use-actual-location";
import { useMekong } from "./context";
export function TravelCare() {
 const uiCopy = useUiCopy();

  const {language}=useMekong(),en=language==="en";const [open,setOpen]=useState(false);const gps=useActualLocation();const [consent,setConsent]=useState(false);
  const sources=useQuery({...travelReferencesQuery(),enabled:open});const nearby=useServerFn(getNearbyTravelCare);
  const care=useQuery({queryKey:["guest-care",gps.position],queryFn:()=>{if(!gps.position)throw new Error(uiCopy.u_bc93ea0c5f);return nearby({data:{...gps.position,consent:true}});},enabled:open&&consent&&!!gps.position,staleTime:1800000,retry:false});
  const verified=(sources.data??[]).filter(r=>["hospital","pharmacy"].includes(r.kind)&&r.latitude!==null&&r.longitude!==null).flatMap(r=>gps.position&&r.latitude!==null&&r.longitude!==null?[{...r,latitude:r.latitude,longitude:r.longitude,distance:distanceKm(gps.position,{latitude:r.latitude,longitude:r.longitude})}]:[]).filter(r=>r.distance<=50).sort((a,b)=>a.distance-b.distance);
  const rows=(care.data?.rows??[]).map(r=>({...r,distance:gps.position?distanceKm(gps.position,r):0})).sort((a,b)=>a.distance-b.distance);
  return <><Button variant="ghost" size="sm" onClick={()=>setOpen(true)}><HeartPulse/>{en?uiCopy.u_0846503cd3:uiCopy.u_0846503cd3}</Button><Dialog open={open} onOpenChange={value=>{setOpen(value);if(!value){gps.clear();setConsent(false);}}}><DialogContent className="reward-dialog"><DialogHeader><DialogTitle>{en?uiCopy.u_0846503cd3:uiCopy.u_0846503cd3}</DialogTitle><DialogDescription>{en?uiCopy.u_7bdfb109d0:uiCopy.u_7bdfb109d0}</DialogDescription></DialogHeader><label className="evidence-row"><input type="checkbox" checked={consent} onChange={e=>{setConsent(e.target.checked);if(!e.target.checked)gps.clear();}}/>{en?uiCopy.u_142355b948:uiCopy.u_142355b948}</label><Button variant="outline" disabled={!consent||gps.locating} onClick={gps.locate}><MapPin/>{gps.locating?(en?uiCopy.u_909cd611ce:uiCopy.u_909cd611ce):(en?uiCopy.u_8a3f1899e3:uiCopy.u_8a3f1899e3)}</Button>{gps.position&&<>
  <h3>{en?uiCopy.u_6cc7555411:uiCopy.u_6cc7555411}</h3>{care.isFetching?<p aria-busy="true">{en?uiCopy.u_d568a52f70:uiCopy.u_d568a52f70}</p>:care.isError||care.data?.unavailable?<p role="status">{en?uiCopy.u_3e52cf1b5c:uiCopy.u_3e52cf1b5c}</p>:(["hospital","pharmacy"] as const).map(kind=>{const r=rows.find(x=>x.kind===kind);return r?<article key={kind} className="care-row"><strong>{r.name}</strong><small>{kind} · {r.distance.toFixed(1)}{uiCopy.u_989e158d07}{en?uiCopy.u_0b7db8de70:uiCopy.u_0b7db8de70}</small><div className="flex gap-2"><Button asChild size="sm" variant="outline"><a href={mapsDirections(r.latitude,r.longitude)} target="_blank" rel="noopener noreferrer">{en?uiCopy.u_982c95c3d7:uiCopy.u_982c95c3d7}<ExternalLink/></a></Button><a className="text-primary text-xs" href={r.source_url} target="_blank" rel="noopener noreferrer">{uiCopy.u_fa78a333f9}</a></div></article>:<p key={kind} className="muted-note">{en?formatUi(uiCopy.u_e2664f9032, [kind]):formatUi(uiCopy.u_e2664f9032, [kind])}</p>;})}
  {care.data?.checked_at&&<small className="muted-note">{en?uiCopy.u_c9de43f01a:uiCopy.u_c9de43f01a}: {new Date(care.data.checked_at).toLocaleString(uiCopy.locale)}{care.data.limited?" · Limited results":""}</small>}
  <h3>{en?uiCopy.u_a35b9ba14b:uiCopy.u_a35b9ba14b}</h3>{verified.length?verified.slice(0,5).map(r=>{const tel=verifiedHotline(r,new Date().toISOString().slice(0,10));return <article className="care-row" key={r.id}><strong>{r.name}</strong><small>{r.distance.toFixed(1)}{uiCopy.u_989e158d07}{en?uiCopy.u_f207f689c2:uiCopy.u_f207f689c2} {r.verified_at}</small><div className="flex flex-wrap gap-2"><Button asChild variant="outline" size="sm"><a href={mapsDirections(r.latitude,r.longitude)} target="_blank" rel="noopener noreferrer">{en?uiCopy.u_982c95c3d7:uiCopy.u_982c95c3d7}</a></Button>{tel&&<Button asChild size="sm"><a href={tel}><Phone/>{r.phone}</a></Button>}<a className="text-primary text-xs" href={r.source_url} target="_blank" rel="noopener noreferrer">{en?uiCopy.u_ce3e3f7147:uiCopy.u_ce3e3f7147}</a></div></article>;}):<p className="muted-note">{en?uiCopy.u_896825f249:uiCopy.u_896825f249}</p>}
  <div className="flex flex-wrap gap-2">{["hospital","pharmacy"].map(kind=><Button asChild key={kind} variant="outline" size="sm"><a href={`https://www.google.com/maps/search/?api=1&query=${kind}+near+${gps.position?.latitude},${gps.position?.longitude}`} target="_blank" rel="noopener noreferrer">{en?formatUi(uiCopy.u_6242accaed, [kind==="pharmacy"?"pharmacies":"hospitals"]):formatUi(uiCopy.u_6242accaed, [kind])}<ExternalLink/></a></Button>)}</div>
  </>}<p className="muted-note text-xs">{en?uiCopy.u_2fffdb4916:uiCopy.u_2fffdb4916}</p></DialogContent></Dialog></>;
}