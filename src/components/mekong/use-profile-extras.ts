import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getProfileExtras } from "@/lib/mekong/data.functions";
import { useMekong } from "./context";
export function useProfileExtras() {
  const { user } = useMekong();
  const fn = useServerFn(getProfileExtras);
  return useQuery({
    queryKey: ["private", user?.id, "extras"],
    enabled: !!user,
    queryFn: () => fn(),
    staleTime: 60_000,
  });
}
