import { queryOptions } from "@tanstack/react-query";
import { getPublicSafety } from "./safety.functions";
export const publicSafetyQuery = queryOptions({ queryKey: ["public-safety"], queryFn: () => getPublicSafety(), staleTime: 60000, refetchInterval: 300000, refetchIntervalInBackground: false });