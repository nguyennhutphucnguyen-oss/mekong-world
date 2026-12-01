import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { FlaskConical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { getApprovalQueue, reviewBusiness, createTestBusiness, deleteTestBusinesses } from "@/lib/mekong/business-hub.functions";
import { MERCHANT_COPY } from "@/lib/mekong/merchant-copy";
import { TEMPLATES, TEMPLATE_GROUPS } from "@/lib/mekong/business-templates";
import { formatUi } from "@/lib/mekong/ui-copy";
import { useMekong } from "./context";

/** Owner console › Businesses › Pending review, plus owner-only test businesses. Server functions recheck the owner role. */
export function AdminBusinessQueue() {
  const { language } = useMekong(), mc = MERCHANT_COPY[language], en = language === "en", client = useQueryClient();
  const queueFn = useServerFn(getApprovalQueue), review = useServerFn(reviewBusiness), create = useServerFn(createTestBusiness), wipe = useServerFn(deleteTestBusinesses);
  const q = useQuery({ queryKey: ["private", "approval-queue"], queryFn: () => queueFn(), retry: false });
  const [target, setTarget] = useState<{ id: string; name: string; approve: boolean; missing: number } | null>(null), [reason, setReason] = useState("");
  const [template, setTemplate] = useState("cafe"), [confirmWipe, setConfirmWipe] = useState(false);
  const refresh = () => { void client.invalidateQueries({ queryKey: ["private", "approval-queue"] }); void client.invalidateQueries({ queryKey: ["private", "managed-businesses"] }); };
  const fail = (e: unknown) => toast.error(`${mc.failed}: ${e instanceof Error ? e.message : String(e)}`);
  const decide = useMutation({ mutationFn: (t: { id: string; approve: boolean }) => review({ data: { place_id: t.id, approve: t.approve, reason: t.approve ? "" : reason.trim() } }),
    onSuccess: r => { toast.success(r.status === "verified" ? mc.approved : mc.rejected); setTarget(null); setReason(""); refresh(); }, onError: fail });
  const add = useMutation({ mutationFn: () => create({ data: { template } }), onSuccess: () => { toast.success(mc.created); refresh(); }, onError: fail });
  const del = useMutation({ mutationFn: () => wipe(), onSuccess: r => { toast.success(formatUi(mc.deleted, [r.deleted])); setConfirmWipe(false); refresh(); }, onError: fail });
  return <section className="grid gap-4 mb-6" aria-labelledby="queue-h">
    <h2 id="queue-h" className="text-lg font-semibold">{mc.queue}</h2>
    {q.isPending ? <p className="muted-note" aria-busy="true">…</p> : q.isError ? <p role="alert">{mc.failed}</p> : !q.data.length ? <p className="muted-note">{mc.queueEmpty}</p> :
      <ul className="grid gap-2">{q.data.map(b => <li key={b.id} className="biz-card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0"><strong className="block truncate">{b.name}</strong><small className="text-muted-foreground">{b.city} · {b.pct}%</small>{b.isTest && <span className="biz-chip test ml-2">{mc.testBadge}</span>}
          <div className="mc-bar"><span style={{ width: `${b.pct}%` }} /></div></div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button asChild size="sm" variant="ghost" className="h-10"><Link to="/business" search={{ id: b.id }}>{mc.open}</Link></Button>
          <Button size="sm" className="h-10" onClick={() => setTarget({ id: b.id, name: b.name, approve: true, missing: b.checklist.filter(c => !c.done).length })}>{mc.approve}</Button>
          <Button size="sm" variant="outline" className="h-10" onClick={() => setTarget({ id: b.id, name: b.name, approve: false, missing: 0 })}>{mc.reject}</Button>
        </div></li>)}</ul>}
    <div className="biz-card grid gap-3">
      <label className="form-label" htmlFor="test-template">{mc.category}</label>
      <select id="test-template" className="field-select h-12" value={template} onChange={e => setTemplate(e.target.value)}>
        {TEMPLATE_GROUPS.map(g => <optgroup key={g.id} label={en ? g.en : g.vi}>{TEMPLATES.filter(t => t.group === g.id).map(t => <option key={t.id} value={t.id}>{en ? t.en : t.vi}</option>)}</optgroup>)}
      </select>
      <Button className="h-12" disabled={add.isPending} onClick={() => add.mutate()}><FlaskConical />{mc.createTest}</Button>
      {confirmWipe ? <div className="grid gap-2"><p className="text-sm">{mc.deleteConfirm}</p><div className="flex gap-2"><Button variant="destructive" className="h-11 flex-1" disabled={del.isPending} onClick={() => del.mutate()}>{mc.deleteTest}</Button><Button variant="outline" className="h-11" onClick={() => setConfirmWipe(false)}>{mc.cancel}</Button></div></div>
        : <Button variant="outline" className="h-12" onClick={() => setConfirmWipe(true)}><Trash2 />{mc.deleteTest}</Button>}
    </div>
    <Sheet open={!!target} onOpenChange={o => !o && setTarget(null)}><SheetContent side="bottom">
      <SheetHeader><SheetTitle>{target?.approve ? mc.approveTitle : mc.rejectTitle}</SheetTitle><SheetDescription>{target?.name}</SheetDescription></SheetHeader>
      {target && (target.approve ? <div className="grid gap-3 p-4"><p className="text-sm">{target.missing ? `${mc.unfinished}: ${target.missing}` : mc.allDone}</p>
        <Button className="h-12" disabled={decide.isPending} onClick={() => decide.mutate({ id: target.id, approve: true })}>{target.missing ? mc.stillApprove : mc.approve}</Button></div>
        : <form className="grid gap-3 p-4" onSubmit={e => { e.preventDefault(); decide.mutate({ id: target.id, approve: false }); }}>
          <label className="form-label" htmlFor="queue-reason">{mc.reasonLabel}</label><Textarea id="queue-reason" rows={4} value={reason} onChange={e => setReason(e.target.value)} minLength={5} maxLength={500} required />
          <Button type="submit" variant="destructive" className="h-12" disabled={decide.isPending || reason.trim().length < 5}>{mc.reject}</Button></form>)}
    </SheetContent></Sheet>
  </section>;
}
