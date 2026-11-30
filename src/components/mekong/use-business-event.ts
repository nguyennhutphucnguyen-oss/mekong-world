import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { recordBusinessEvent } from "@/lib/mekong/journey.functions";
import { useMekong } from "./context";
export function useBusinessEvent(placeId:string,isBusiness:boolean) {
  const record=useServerFn(recordBusinessEvent);const {ready,user}=useMekong();
  function event(kind:"view"|"directions") {
    if(!isBusiness || !user)return;
    void record({data:{place_id:placeId,kind}}).catch(()=>{});
  }
  useEffect(()=>{if(ready)event("view");},[placeId,isBusiness,ready,user?.id]);
  return ()=>event("directions");
}