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
  const [status, setStatus] = useState<(typeof statuses)[number]>("flagged");
  const [page, setPage] = useState(0);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const list = useServerFn(getFounderCheckins);
  const review = useServerFn(reviewCheckin);
  const client = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "checkins", status, page], queryFn: () => list({ data: { page, status } }) });
  const m = useMutation({ mutationFn: review, onSuccess: () => { client.invalidateQueries({ queryKey: ["admin", "checkins"] }); toast.success(en ? "Saved; rank recalculated" : "Đã lưu; hạng được tính lại"); }, onError: (e) => toast.error(e.message) });
  return <section className="founder-section">
    <h2>{en ? "Check-in monitoring" : "Giám sát check-in"}</h2>
    <p className="muted-note">{en ? "Held check-ins do not count toward Explorer ranks until approved. Revoking removes the place from the member's count. No coordinates are stored." : "Check-in tạm giữ không tính hạng cho đến khi duyệt. Thu hồi sẽ trừ khỏi số địa điểm. Không lưu tọa độ."}</p>
    <div className="flex gap-2 my-3">{statuses.map((s) => <Button key={s} size="sm" variant={s === status ? "secondary" : "ghost"} onClick={() => { setStatus(s); setPage(0); }}>{s}</Button>)}</div>
    {q.isPending ? <p aria-busy="true">…</p> : q.isError ? <p role="alert">{q.error.message}</p> : q.data.rows.length === 0 ? <p className="muted-note">{en ? "Nothing here." : "Không có mục nào."}</p> :
      <ul className="grid gap-2">{q.data.rows.map((r) => <li key={r.id} className="form-panel grid gap-2">
        <div className="flex justify-between gap-2 flex-wrap"><strong>{r.places?.name ?? r.reference_places?.name}</strong><small>@{r.profiles?.handle} · {new Date(r.created_at).toLocaleString()}</small></div>
        <small>{en ? "Distance" : "Khoảng cách"} {r.distance_m} m · ±{r.accuracy_m} m{r.signals.length ? ` · ${r.signals.join(", ")}` : ""}</small>
        {r.explorer_checkin_appeals?.filter((a) => !a.resolved).map((a, i) => <p key={i} className="text-sm"><strong>{en ? "Appeal:" : "Khiếu nại:"}</strong> {a.reason}</p>)}
        <Input aria-label={en ? "Review note" : "Ghi chú"} value={notes[r.id] ?? ""} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} maxLength={1000} />
        <div className="flex gap-2">{r.status !== "verified" && <Button size="sm" disabled={m.isPending} onClick={() => m.mutate({ data: { id: r.id, status: "verified", note: notes[r.id] ?? "" } })}>{en ? "Approve" : "Duyệt"}</Button>}{r.status !== "revoked" && <Button size="sm" variant="outline" disabled={m.isPending} onClick={() => m.mutate({ data: { id: r.id, status: "revoked", note: notes[r.id] ?? "" } })}>{en ? "Revoke" : "Thu hồi"}</Button>}</div>
      </li>)}</ul>}
    {q.data && <AdminPagination page={page} total={q.data.total} pageSize={20} onPage={setPage} />}
  </section>;
}
