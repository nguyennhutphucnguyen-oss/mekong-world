import { queryOptions } from "@tanstack/react-query";
import { getTravelReferences } from "./journey.functions";
export const travelReferencesQuery = (country?:string) => queryOptions({queryKey:["travel-references",country??"global"],queryFn:()=>getTravelReferences({data:country?{country}:{}}),staleTime:60000});