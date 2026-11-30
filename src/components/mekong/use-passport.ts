import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useMekong } from "./context";
const identity = z.object({ frame: z.string(), en: z.string(), vi: z.string(), badges: z.array(z.object({ id: z.string(), en: z.string(), vi: z.string() })) });
export type PassportIdentity = z.infer<typeof identity>;
/** Public rank frame + awarded badges for published authors (never balances). */
export function usePassportIdentities(ids: (string | undefined)[]) {
  const { user } = useMekong();
  const users = [...new Set(ids.filter((i): i is string => !!i))].sort();
  return useQuery({
    queryKey: ["passport-identity", user?.id ?? "anon", users],
    enabled: users.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const r = await supabase.rpc("passport_identities", { _users: users });
      if (r.error) throw new Error(r.error.message);
      return z.record(z.string(), identity).parse(r.data ?? {});
    },
  });
}
export function useMyPassport(page = 0) {
  const { user } = useMekong();
  return useQuery({
    queryKey: ["private", "passport", user?.id, page],
    enabled: !!user,
    queryFn: async () => {
      if (!user) throw new Error("Sign in required");
      const [bal, history, ranks] = await Promise.all([
        supabase.rpc("my_passport"),
        supabase.from("passport_points").select("id,kind,amount,reason,created_at,reward_type,metadata", { count: "exact" }).eq("user_id", user.id).order("created_at", { ascending: false }).order("id").range(page * 25, page * 25 + 24),
        supabase.from("passport_ranks").select("id,min,en,vi,frame").order("min"),
      ]);
      if (bal.error || history.error || ranks.error) throw new Error("Passport unavailable");
      const b = z.object({ lifetime: z.number(), redeemable: z.number() }).parse(bal.data);
      return { ...b, history: history.data, historyTotal: history.count ?? 0, ranks: ranks.data.map((r) => ({ ...r, min: Number(r.min), frame: r.frame as "explorer" })) };
    },
  });
}