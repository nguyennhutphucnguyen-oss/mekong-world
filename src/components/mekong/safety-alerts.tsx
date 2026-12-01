import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, ExternalLink, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMySafety } from "@/lib/mekong/safety.functions";
import { type SafetyAlert, PUSH_DELIVERY_ENABLED } from "@/lib/mekong/safety";
import { useMekong } from "./context";
import { TranslatedContent } from "./translated-content";
export function SafetyAlerts({ rows, pending = false, unavailable = false }: { rows: SafetyAlert[]; pending?: boolean; unavailable?: boolean | undefined }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  return <div aria-live="polite">{pending ? <p aria-busy="true" className="py-4 text-muted-foreground">{en ? uiCopy.u_1795c3a97f : uiCopy.u_1795c3a97f}</p> : unavailable ? <p role="status" className="py-4 text-muted-foreground">{en ? uiCopy.u_efbd40ecca : uiCopy.u_efbd40ecca}</p> : !rows.length ? <p className="py-4 text-sm text-muted-foreground">{en ? uiCopy.u_2b29456d00 : uiCopy.u_2b29456d00}</p> : rows.map(a => <article key={a.id} className="my-3 rounded-lg border border-border p-4"><div className="flex items-start gap-3"><TriangleAlert size={20} className={a.severity === uiCopy.u_910a4dd6f3 ? "shrink-0 text-destructive" : "shrink-0 text-primary"} /><div className="min-w-0"><p className="text-xs uppercase text-muted-foreground">{a.kind} · {a.severity}</p><h3 className="mt-1 text-base font-semibold">{a.title}</h3></div></div><div className="mt-3 text-sm"><TranslatedContent kind="alert" id={a.id} original={a.translations[language] || a.summary} source={a.translations[language]?language:"auto"}/></div><p className="mt-3 text-xs text-muted-foreground">{a.area_label}</p><p className="mt-2 text-xs text-muted-foreground">{en ? uiCopy.u_afca29a74c : uiCopy.u_afca29a74c}: {new Date(a.source_time).toLocaleString(uiCopy.locale)} · {en ? uiCopy.u_6449afb133 : uiCopy.u_6449afb133}: {new Date(a.verified_at).toLocaleString(uiCopy.locale)} · {en ? uiCopy.u_6a194d8a40 : uiCopy.u_6a194d8a40}: {new Date(a.expires_at).toLocaleString(uiCopy.locale)}</p><a className="mt-3 inline-flex items-center gap-1 break-all text-sm text-primary" href={a.source_url} target="_blank" rel="noopener noreferrer">{a.source_name}<ExternalLink size={14} /></a></article>)}</div>;
}
export function JourneySafetyBrief() {
 const uiCopy = useUiCopy();

  const { user, language } = useMekong(), en = language === "en", get = useServerFn(getMySafety);
  const q = useQuery({ queryKey: ["private", "my-safety", user?.id], queryFn: () => get(), enabled: !!user, staleTime: 60000, refetchInterval: 300000, refetchIntervalInBackground: false, retry: false });
  return <details className="mb-6 border-y border-border py-4"><summary className="flex cursor-pointer items-center gap-2 font-medium text-primary"><ShieldCheck size={18} />{en ? uiCopy.u_5a09d3c4ad : uiCopy.u_5a09d3c4ad}{q.data?.rows.length ? ` · ${q.data.rows.length}` : ""}</summary><div className="pt-3">{user ? <SafetyAlerts rows={q.data?.rows ?? []} pending={q.isFetching} unavailable={q.isError} /> : null}<p className="my-3 text-xs text-muted-foreground">{en ? uiCopy.u_f1bac59de9 : uiCopy.u_f1bac59de9}</p>{!PUSH_DELIVERY_ENABLED && <p className="my-3 text-xs text-muted-foreground">{en ? uiCopy.u_ee455c2693 : uiCopy.u_ee455c2693}</p>}<Button asChild size="sm" variant="outline"><Link to="/weather">{en ? uiCopy.u_723513bc11 : uiCopy.u_723513bc11}</Link></Button></div></details>;
}