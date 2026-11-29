import { queryOptions } from "@tanstack/react-query";
import { getDiscovery } from "./data.functions";
export const discoveryQuery = queryOptions({
  queryKey: ["discovery"],
  queryFn: () => getDiscovery(),
  staleTime: 30_000,
  refetchInterval: 240_000,
});
export type Discovery = Awaited<ReturnType<typeof getDiscovery>>;
export type Place = Discovery["places"][number];
export type Moment = Discovery["posts"][number];
