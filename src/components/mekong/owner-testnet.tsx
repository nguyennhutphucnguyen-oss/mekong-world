import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { configurePiSetup } from "@/lib/mekong/pi.functions";
import { piSetupQuery } from "@/lib/mekong/pi.queries";
import { piSettingsSchema } from "@/lib/mekong/pi";
import { useMekong } from "./context";

export function OwnerTestnet() {
 const uiCopy = useUiCopy();

  const {language} = useMekong(), en = language === "en", q = useQuery(piSetupQuery), client = useQueryClient(), save = useServerFn(configurePiSetup);
  const m = useMutation({mutationFn: (form: FormData) => save({data: piSettingsSchema.parse({development_origin: form.get("origin"), registered_testnet: true, enabled: form.get("enabled") === "on"})}), onSuccess: () => {void client.invalidateQueries({queryKey: piSetupQuery.queryKey}); toast.success(en ? uiCopy.u_e002458ed5 : uiCopy.u_e002458ed5);}, onError: e => toast.error(e.message)});
  if (q.isPending) return <p role="status">…</p>;
  if (q.isError) return <p role="alert">{q.error.message}</p>;
  return <section className="grid gap-4 max-w-xl"><h2 className="text-xl font-semibold">{uiCopy.u_5417d63f44}</h2><p>{en ? uiCopy.u_c9c15d5bea : uiCopy.u_c9c15d5bea}</p><form key={q.data.development_origin} className="grid gap-4" onSubmit={e => {e.preventDefault(); m.mutate(new FormData(e.currentTarget));}}><label className="grid gap-2">{en ? uiCopy.u_3066170c05 : uiCopy.u_3066170c05}<Input name="origin" type="url" required defaultValue={q.data.development_origin ?? ""}/></label><label className="flex items-center gap-2"><input name="enabled" type="checkbox" defaultChecked={q.data.enabled}/>{en ? uiCopy.u_ab7702aeef : uiCopy.u_ab7702aeef}</label><Button type="submit" disabled={m.isPending}>{en ? uiCopy.u_a306970e8b : uiCopy.u_a306970e8b}</Button></form></section>;
}