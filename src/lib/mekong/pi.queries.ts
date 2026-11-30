import { queryOptions } from "@tanstack/react-query";
import { getPiSetup } from "./pi.functions";
export const piSetupQuery = queryOptions({ queryKey: ["pi-setup"], queryFn: () => getPiSetup(), staleTime: 60000 });