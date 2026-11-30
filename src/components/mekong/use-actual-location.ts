import { useState } from "react";
import { toast } from "sonner";
export function useActualLocation() {
  const [position,setPosition]=useState<{latitude:number;longitude:number}|null>(null);
  const [locating,setLocating]=useState(false);
  function locate() {
    if(!navigator.geolocation){toast.error("Location unavailable");return;}
    setLocating(true);navigator.geolocation.getCurrentPosition(p=>{setPosition({latitude:p.coords.latitude,longitude:p.coords.longitude});setLocating(false);},()=>{setLocating(false);toast.error("Location unavailable. Your selected destination has not changed.");},{enableHighAccuracy:true,maximumAge:0,timeout:10000});
  }
  return {position,locating,locate,clear:()=>setPosition(null)};
}