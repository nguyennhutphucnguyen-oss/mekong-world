import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Compass, MapPinCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { appealCheckin, checkInAtPlace, getMyExplorer, getNearbyCheckinPlaces } from "@/lib/mekong/checkin.functions";
import { explorerRank, explorerSummary } from "@/lib/mekong/explorer";

export function useMyExplorer(enabled = true) {
  const fn = useServerFn(getMyExplorer);
  return useQuery({ queryKey: ["private", "explorer"], queryFn: () => fn(), enabled, staleTime: 60_000 });
}

export function ExplorerChip({ en, count, onOpen }: { en: boolean; count: number; onOpen: () => void }) {
  const { rank } = explorerRank(count);
  return <button type="button" className="explorer-chip" onClick={onOpen} aria-label={en ? `Explorer rank ${rank.en}, ${count} places` : `Hạng ${rank.vi}, ${count} địa điểm`}>
    <Compass size={14} /><span>{en ? rank.en : rank.vi}</span><small>{count}</small>
  </button>;
}

export function ExplorerPassport({ en }: { en: boolean }) {
  const q = useMyExplorer();
  const client = useQueryClient();
  const appealFn = useServerFn(appealCheckin);
  const [appealing, setAppealing] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const appeal = useMutation({ mutationFn: (id: string) => appealFn({ data: { id, reason } }), onSuccess: () => { setAppealing(null); setReason(""); client.invalidateQueries({ queryKey: ["private", "explorer"] }); toast.success(en ? "Appeal sent to the founder" : "Đã gửi khiếu nại"); }, onError: (e) => toast.error(e.message) });
  if (q.isPending) return <p aria-busy="true">{en ? "Loading…" : "Đang tải…"}</p>;
  if (q.isError) return <p role="alert">{q.error.message}</p>;
  const rows = q.data.checkins;
  const s = explorerSummary(rows);
  const p = explorerRank(s.places);
  const held = rows.filter((r) => r.status !== "verified");
  return <div className="explorer-passport">
    <div className="explorer-hero"><Compass /><div><small>Mekong Explorer</small><strong>{en ? p.rank.en : p.rank.vi}</strong></div></div>
    <div className="explorer-progress" role="progressbar" aria-valuenow={Math.round(p.percent)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${p.percent}%` }} /></div>
    <p className="muted-note">{p.next ? (en ? `${p.remaining} more verified places to ${p.next.en}` : `Còn ${p.remaining} địa điểm xác minh để đạt ${p.next.vi}`) : (en ? "Highest Explorer rank reached" : "Đã đạt hạng cao nhất")}</p>
    <dl className="explorer-stats"><div><dt>{en ? "Places" : "Địa điểm"}</dt><dd>{s.places}</dd></div><div><dt>{en ? "Localities" : "Địa phương"}</dt><dd>{s.localities}</dd></div><div><dt>{en ? "Countries" : "Quốc gia"}</dt><dd>{s.countries}</dd></div></dl>
    <h3>{en ? "Visited places" : "Nơi đã đến"}</h3>
    {rows.filter((r) => r.status === "verified").length ? <ul className="explorer-list">{rows.filter((r) => r.status === "verified").map((r) => <li key={r.id}>{r.place_id ? <Link to="/places/$id" params={{ id: r.place_id }}><MapPinCheck size={16} /><span className="min-w-0 truncate">{(en ? r.places?.name : r.places?.name_vi || r.places?.name) ?? ""}</span><small>{[r.locality, r.country_code].filter(Boolean).join(", ")}</small></Link> : <div className="explorer-ref"><MapPinCheck size={16} /><span className="min-w-0 truncate">{(en ? r.reference_places?.name_en || r.reference_places?.name : r.reference_places?.name) ?? ""}</span><small>{[r.locality, r.country_code].filter(Boolean).join(", ")}</small></div>}</li>)}</ul>
      : <p className="muted-note">{en ? "Check in at a place on its page when you are there." : "Check-in trên trang địa điểm khi bạn đang ở đó."}</p>}
    {held.length > 0 && <><h3>{en ? "Under review" : "Đang xem xét"}</h3><ul className="explorer-list">{held.map((r) => <li key={r.id}><div className="w-full"><div className="flex justify-between gap-2"><span className="truncate">{r.places?.name ?? r.reference_places?.name}</span><small>{r.status === "flagged" ? (en ? "Held for review" : "Tạm giữ") : (en ? "Not counted" : "Không tính")}</small></div>
      {q.data.openAppeals.includes(r.id) ? <small className="muted-note">{en ? "Appeal open" : "Đang khiếu nại"}</small> : appealing === r.id ? <div className="mt-2 grid gap-2"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} placeholder={en ? "Tell us about your visit" : "Mô tả chuyến ghé thăm"} /><Button size="sm" disabled={reason.trim().length < 10 || appeal.isPending} onClick={() => appeal.mutate(r.id)}>{en ? "Send appeal" : "Gửi khiếu nại"}</Button></div> : <Button size="sm" variant="link" className="px-0" onClick={() => setAppealing(r.id)}>{en ? "Appeal" : "Khiếu nại"}</Button>}</div></li>)}</ul></>}
    <p className="muted-note">{en ? "Each place counts once. Location checks help prevent fake visits but cannot detect every spoofed GPS. Your coordinates are not stored." : "Mỗi nơi tính một lần. Kiểm tra vị trí giúp ngăn gian lận nhưng không phát hiện được mọi GPS giả. Tọa độ của bạn không được lưu."}</p>
  </div>;
}

const messages: Record<string, [string, string]> = {
  verified: ["Checked in! Added to your Passport.", "Đã check-in! Đã thêm vào Hộ chiếu."],
  flagged: ["Check-in received and held for a quick review.", "Đã nhận check-in, đang chờ xem xét."],
  already: ["You've already checked in here.", "Bạn đã check-in ở đây rồi."],
  too_far: ["You seem too far from this place. Try again when you arrive.", "Bạn có vẻ còn xa nơi này. Hãy thử lại khi đến."],
  inaccurate: ["Location is not precise enough. Move outdoors and try again.", "Vị trí chưa đủ chính xác. Hãy ra ngoài trời và thử lại."],
  stale: ["Location was too old. Please try again.", "Vị trí đã cũ. Vui lòng thử lại."],
  replay: ["This check-in was already submitted.", "Check-in này đã được gửi."],
  unavailable: ["Check-in is not available for this place.", "Địa điểm này chưa hỗ trợ check-in."],
};

export function CheckInButton({ placeId, referenceId, en, label }: { placeId?: string | undefined; referenceId?: string | undefined; en: boolean; label?: string }) {
  const fn = useServerFn(checkInAtPlace);
  const client = useQueryClient();
  const [locating, setLocating] = useState(false);
  const m = useMutation({ mutationFn: fn, onSuccess: (r) => { const msg = messages[r.result] ?? messages["unavailable"]!; (r.result === "verified" || r.result === "flagged" || r.result === "already" ? toast.success : toast.error)(en ? msg[0] : msg[1]); client.invalidateQueries({ queryKey: ["private", "explorer"] }); }, onError: (e) => toast.error(e.message) });
  function go() {
    if (label && !window.confirm(en ? `Check in at ${label}?` : `Check-in tại ${label}?`)) return;
    if (!navigator.geolocation) { toast.error(en ? "Location is not supported on this device." : "Thiết bị không hỗ trợ vị trí."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition((p) => {
      setLocating(false);
      m.mutate({ data: { ...(placeId ? { place_id: placeId } : { reference_id: referenceId }), latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy, captured_at: new Date(Math.min(p.timestamp, Date.now())).toISOString(), nonce: crypto.randomUUID() } });
    }, (e) => { setLocating(false); toast.error(e.code === 1 ? (en ? "Allow location access to check in. Nothing was recorded." : "Hãy cho phép truy cập vị trí để check-in. Chưa ghi nhận gì.") : (en ? "Location unavailable. Please try again." : "Không lấy được vị trí. Vui lòng thử lại.")); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
  }
  const busy = locating || m.isPending;
  return <Button variant="outline" onClick={go} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <MapPinCheck />}{en ? "Check in" : "Check-in"}</Button>;
}

/** Places near a consented fix that can be checked in; each tap still asks for confirmation and a fresh server-validated fix. */
export function NearbyCheckIns({ en, position }: { en: boolean; position: { latitude: number; longitude: number } }) {
  const fn = useServerFn(getNearbyCheckinPlaces);
  const q = useQuery({ queryKey: ["checkin-nearby", Math.round(position.latitude * 1000), Math.round(position.longitude * 1000)], queryFn: () => fn({ data: position }), staleTime: 60_000 });
  if (q.isPending) return <p aria-busy="true" className="muted-note">{en ? "Finding places you can check in…" : "Đang tìm nơi có thể check-in…"}</p>;
  if (q.isError || !q.data.length) return <p className="muted-note">{en ? "No verified place within 1 km to check in yet." : "Chưa có địa điểm xác minh trong 1 km để check-in."}</p>;
  return <ul className="explorer-list">{q.data.map((p) => { const name = en ? p.name : p.name_vi || p.name; return <li key={p.key}><div className="explorer-ref"><MapPinCheck size={16} /><span className="min-w-0 truncate">{name}{p.source_url && <> · <a className="text-xs text-primary" href={p.source_url} target="_blank" rel="noopener noreferrer">{en ? "source" : "nguồn"}</a></>}</span><small>{p.distance} m</small></div><div className="mt-1"><CheckInButton placeId={p.place_id} referenceId={p.reference_id} en={en} label={name} /></div></li>; })}</ul>;
}
