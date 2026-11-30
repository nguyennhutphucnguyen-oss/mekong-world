import { queryOptions } from "@tanstack/react-query";
import { getCountryForum } from "./forum.functions";
export const forumQuery = (country: string, page = 0, post?: string) => queryOptions({ queryKey: ["forum", country, page, post ?? ""], queryFn: () => getCountryForum({ data: { country, page, ...(post ? { post } : {}) } }), staleTime: 30000, refetchInterval: 240000 });