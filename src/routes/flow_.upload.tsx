import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { pageHead } from "@/lib/mekong/content";
import { FlowComposer } from "@/components/mekong/flow-composer";
export const Route=createFileRoute("/flow_/upload")({validateSearch:z.object({edit:z.uuid().optional()}),head:()=>pageHead("Share to Mekong Flow","Share original or legally attributed photos and short videos with real media safety review and licensed optional music."),component:()=>{const s=Route.useSearch();return <FlowComposer edit={s.edit}/>;}});
