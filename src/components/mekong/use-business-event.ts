import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { recordBusinessEvent } from "@/lib/mekong/journey.functions";
import { useMekong } from "./context";
export function useBusinessEvent(placeId:string,isBusiness:boolean) {
  const record=useServerFn(recordBusinessEvent);const {ready,user}=useMekong();
  function event(kind:"view"|"directions") {
    if(!isBusiness)return;
    try { let session=sessionStorage.getItem("mekong-insight-session");if(!session){session=crypto.randomUUID();sessionStorage.setItem("mekong-insight-session",session);}void record({data:{place_id:placeId,kind,session}}).catch(()=>{}); } catch { /* Storage denied: tracking is optional, not a prerequisite for browsing. */ }
  }
  useEffect(()=>{if(ready)event("view");},[placeId,isBusiness,ready,user?.id]);
  return ()=>event("directions");
}