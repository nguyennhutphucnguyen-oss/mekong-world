import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getFounderCheckins, reviewCheckin } from "@/lib/mekong/checkin.functions";
import { AdminPagination } from "@/components/mekong/admin-pagination";
const statuses = ["flagged", "verified", "revoked"] as const;
export function AdminCheckins({ en }: { en: boolean }) {
 const uiCopy = useUiCopy();

  const [status, setStatus] = useState<(typeof statuses)[number]>("flagged");
  const [page, setPage] = useState(0);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const list = useServerFn(getFounderCheckins);
  const review = useServerFn(reviewCheckin);
  const client = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "checkins", status, page], queryFn: () => list({ data: { page, status } }) });
  const m = useMutation({ mutationFn: review, onSuccess: () => { client.invalidateQueries({ queryKey: ["admin", "checkins"] }); toast.success(en ? uiCopy.u_4f693497b9 : uiCopy.u_4f693497b9); }, onError: (e) => toast.error(e.message) });
  return <section className="founder-section">
    <h2>{en ? uiCopy.u_8f10c9ab6c : uiCopy.u_8f10c9ab6c}</h2>
    <p className="muted-note">{en ? uiCopy.u_0792726e5b : uiCopy.u_0792726e5b}</p>
    <div className="flex gap-2 my-3">{statuses.map((s) => <Button key={s} size="sm" variant={s === status ? "secondary" : "ghost"} onClick={() => { setStatus(s); setPage(0); }}>{s}</Button>)}</div>
    {q.isPending ? <p aria-busy="true">…</p> : q.isError ? <p role="alert">{q.error.message}</p> : q.data.rows.length === 0 ? <p className="muted-note">{en ? uiCopy.u_7abec9a3e1 : uiCopy.u_7abec9a3e1}</p> :
      <ul className="grid gap-2">{q.data.rows.map((r) => <li key={r.id} className="form-panel grid gap-2">
        <div className="flex justify-between gap-2 flex-wrap"><strong>{r.places?.name ?? r.reference_places?.name}</strong><small>@{r.profiles?.handle} · {new Date(r.created_at).toLocaleString(uiCopy.locale)}</small></div>
        <small>{en ? uiCopy.u_9e1b94e133 : uiCopy.u_9e1b94e133} {r.distance_m}{uiCopy.u_b6dd034733}{r.accuracy_m}{uiCopy.u_6b0d31c0d5}{r.signals.length ? ` · ${r.signals.join(", ")}` : ""}</small>
        {r.explorer_checkin_appeals?.filter((a) => !a.resolved).map((a, i) => <p key={i} className="text-sm"><strong>{en ? uiCopy.u_dfcdac89ac : uiCopy.u_dfcdac89ac}</strong> {a.reason}</p>)}
        <Input aria-label={en ? uiCopy.u_02f03f68e7 : uiCopy.u_02f03f68e7} value={notes[r.id] ?? ""} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} maxLength={1000} />
        <div className="flex gap-2">{r.status !== "verified" && <Button size="sm" disabled={m.isPending} onClick={() => m.mutate({ data: { id: r.id, status: "verified", note: notes[r.id] ?? "" } })}>{en ? uiCopy.u_f983b01bb0 : uiCopy.u_f983b01bb0}</Button>}{r.status !== "revoked" && <Button size="sm" variant="outline" disabled={m.isPending} onClick={() => m.mutate({ data: { id: r.id, status: "revoked", note: notes[r.id] ?? "" } })}>{en ? uiCopy.u_05cce97f74 : uiCopy.u_05cce97f74}</Button>}</div>
      </li>)}</ul>}
    {q.data && <AdminPagination page={page} total={q.data.total} pageSize={20} onPage={setPage} />}
  </section>;
}
