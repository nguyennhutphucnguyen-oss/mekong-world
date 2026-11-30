import { queryOptions } from "@tanstack/react-query";
import { getFlow,getPublicBeautySettings } from "./flow.functions";
export const flowQuery=(page=0,post?:string,gps?:{latitude:number;longitude:number})=>queryOptions({queryKey:["flow",page,post??"",gps?.latitude,gps?.longitude],queryFn:()=>getFlow({data:{page,...(post?{post}:{}),...(gps?{...gps,consent:true}:{})}}),staleTime:60000,refetchInterval:240000});
export const beautySettingsQuery=queryOptions({queryKey:["beauty-flow-settings"],queryFn:()=>getPublicBeautySettings(),staleTime:30000});
export type FlowData=Awaited<ReturnType<typeof getFlow>>;
export type MusicTrack=FlowData["music"][number];
