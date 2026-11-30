import { queryOptions } from "@tanstack/react-query";
import { getGlobalExplore } from "./global-places.functions";
import type { z } from "zod";
import type { exploreSearchSchema } from "./global-places";
export const globalExploreQuery=(search:z.infer<typeof exploreSearchSchema>)=>queryOptions({queryKey:["global-explore",search],queryFn:()=>getGlobalExplore({data:search}),staleTime:30000});