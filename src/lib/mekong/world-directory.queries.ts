import { queryOptions } from "@tanstack/react-query";
import { getCountryPhotoCounts } from "./forum.functions";
export const worldDirectoryQuery = queryOptions({ queryKey: ["world-directory"], queryFn: () => getCountryPhotoCounts(), staleTime: 60000, refetchInterval: 240000 });