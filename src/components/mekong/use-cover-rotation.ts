import { useEffect,useState } from "react";
import { COVER_ROTATION_MS,nextCoverIndex } from "@/lib/mekong/cover-rotation";
export function useCoverRotation(count:number,key:string){
 const [index,setIndex]=useState(0);
 useEffect(()=>{
  setIndex(0);let timer:number|undefined;
  const schedule=()=>{if(timer!==undefined)window.clearInterval(timer);timer=undefined;if(document.visibilityState==="visible"&&count>1)timer=window.setInterval(()=>setIndex(i=>nextCoverIndex(i,count)),COVER_ROTATION_MS);};
  schedule();document.addEventListener("visibilitychange",schedule);return()=>{if(timer!==undefined)window.clearInterval(timer);document.removeEventListener("visibilitychange",schedule);};
 },[count,key]);return index<count?index:0;
}