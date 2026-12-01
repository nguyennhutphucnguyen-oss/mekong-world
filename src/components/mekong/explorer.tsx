import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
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
 const uiCopy = useUiCopy();

  const { rank } = explorerRank(count);
  return <button type="button" className="explorer-chip" onClick={onOpen} aria-label={en ? formatUi(uiCopy.u_5cadfd2d79, [rank.en, count]) : formatUi(uiCopy.u_5cadfd2d79, [rank.vi, count])}>
    <Compass size={14} /><span>{en ? rank.en : rank.vi}</span><small>{count}</small>
  </button>;
}

export function ExplorerPassport({ en }: { en: boolean }) {
 const uiCopy = useUiCopy();

  const q = useMyExplorer();
  const client = useQueryClient();
  const appealFn = useServerFn(appealCheckin);
  const [appealing, setAppealing] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const appeal = useMutation({ mutationFn: (id: string) => appealFn({ data: { id, reason } }), onSuccess: () => { setAppealing(null); setReason(""); client.invalidateQueries({ queryKey: ["private", "explorer"] }); toast.success(en ? uiCopy.u_db2febdaae : uiCopy.u_db2febdaae); }, onError: (e) => toast.error(e.message) });
  if (q.isPending) return <p aria-busy="true">{en ? uiCopy.u_577a1d5910 : uiCopy.u_577a1d5910}</p>;
  if (q.isError) return <p role="alert">{q.error.message}</p>;
  const rows = q.data.checkins;
  const s = explorerSummary(rows);
  const p = explorerRank(s.places);
  const held = rows.filter((r) => r.status !== "verified");
  return <div className="explorer-passport">
    <div className="explorer-hero"><Compass /><div><small>{uiCopy.u_c3111a8ed9}</small><strong>{en ? p.rank.en : p.rank.vi}</strong></div></div>
    <div className="explorer-progress" role="progressbar" aria-valuenow={Math.round(p.percent)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${p.percent}%` }} /></div>
    <p className="muted-note">{p.next ? (en ? formatUi(uiCopy.u_4ec1afb68d, [p.remaining, p.next.en]) : formatUi(uiCopy.u_4ec1afb68d, [p.remaining, p.next.vi])) : (en ? uiCopy.u_aadcae40e7 : uiCopy.u_aadcae40e7)}</p>
    <dl className="explorer-stats"><div><dt>{en ? uiCopy.u_c9805922f7 : uiCopy.u_c9805922f7}</dt><dd>{s.places}</dd></div><div><dt>{en ? uiCopy.u_0fdc1db3bc : uiCopy.u_0fdc1db3bc}</dt><dd>{s.localities}</dd></div><div><dt>{en ? uiCopy.u_99962bacb4 : uiCopy.u_99962bacb4}</dt><dd>{s.countries}</dd></div></dl>
    <h3>{en ? uiCopy.u_06249d1f25 : uiCopy.u_06249d1f25}</h3>
    {rows.filter((r) => r.status === "verified").length ? <ul className="explorer-list">{rows.filter((r) => r.status === "verified").map((r) => <li key={r.id}>{r.place_id ? <Link to="/places/$id" params={{ id: r.place_id }}><MapPinCheck size={16} /><span className="min-w-0 truncate">{(en ? r.places?.name : r.places?.name_vi || r.places?.name) ?? ""}</span><small>{[r.locality, r.country_code].filter(Boolean).join(", ")}</small></Link> : <div className="explorer-ref"><MapPinCheck size={16} /><span className="min-w-0 truncate">{(en ? r.reference_places?.name_en || r.reference_places?.name : r.reference_places?.name) ?? ""}</span><small>{[r.locality, r.country_code].filter(Boolean).join(", ")}</small></div>}</li>)}</ul>
      : <p className="muted-note">{en ? uiCopy.u_04d017f9ab : uiCopy.u_04d017f9ab}</p>}
    {held.length > 0 && <><h3>{en ? uiCopy.u_1c10b63175 : uiCopy.u_1c10b63175}</h3><ul className="explorer-list">{held.map((r) => <li key={r.id}><div className="w-full"><div className="flex justify-between gap-2"><span className="truncate">{r.places?.name ?? r.reference_places?.name}</span><small>{r.status === "flagged" ? (en ? uiCopy.u_8d7adeb129 : uiCopy.u_8d7adeb129) : (en ? uiCopy.u_99a75eb207 : uiCopy.u_99a75eb207)}</small></div>
      {q.data.openAppeals.includes(r.id) ? <small className="muted-note">{en ? uiCopy.u_adcc49f8a2 : uiCopy.u_adcc49f8a2}</small> : appealing === r.id ? <div className="mt-2 grid gap-2"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} placeholder={en ? uiCopy.u_a178e82be4 : uiCopy.u_a178e82be4} /><Button size="sm" disabled={reason.trim().length < 10 || appeal.isPending} onClick={() => appeal.mutate(r.id)}>{en ? uiCopy.u_bf2126424f : uiCopy.u_bf2126424f}</Button></div> : <Button size="sm" variant="link" className="px-0" onClick={() => setAppealing(r.id)}>{en ? uiCopy.u_50e77836c3 : uiCopy.u_50e77836c3}</Button>}</div></li>)}</ul></>}
    <p className="muted-note">{en ? uiCopy.u_afc4295d4b : uiCopy.u_afc4295d4b}</p>
  </div>;
}

const messages: Record<string, [string, string]> = {
  verified: [UI_COPY.en.u_0d31d9b448, UI_COPY.vi.u_0d31d9b448],
  flagged: [UI_COPY.en.u_9326b7bb03, UI_COPY.vi.u_9326b7bb03],
  already: [UI_COPY.en.u_d89b20a7dc, UI_COPY.vi.u_d89b20a7dc],
  too_far: [UI_COPY.en.u_f416e2fc22, UI_COPY.vi.u_f416e2fc22],
  inaccurate: [UI_COPY.en.u_b1cb99e464, UI_COPY.vi.u_b1cb99e464],
  stale: [UI_COPY.en.u_87a808801e, UI_COPY.vi.u_87a808801e],
  replay: [UI_COPY.en.u_7fd2e361c5, UI_COPY.vi.u_7fd2e361c5],
  unavailable: [UI_COPY.en.u_92b8938a2e, UI_COPY.vi.u_92b8938a2e],
};

export function CheckInButton({ placeId, referenceId, en, label }: { placeId?: string | undefined; referenceId?: string | undefined; en: boolean; label?: string }) {
 const uiCopy = useUiCopy();

  const fn = useServerFn(checkInAtPlace);
  const client = useQueryClient();
  const [locating, setLocating] = useState(false);
  const m = useMutation({ mutationFn: fn, onSuccess: (r) => { const msg = messages[r.result] ?? messages["unavailable"]!; (r.result === "verified" || r.result === "flagged" || r.result === "already" ? toast.success : toast.error)(en ? msg[0] : msg[1]); client.invalidateQueries({ queryKey: ["private", "explorer"] }); }, onError: (e) => toast.error(e.message) });
  function go() {
    if (label && !window.confirm(en ? formatUi(uiCopy.u_a9bc424923, [label]) : formatUi(uiCopy.u_a9bc424923, [label]))) return;
    if (!navigator.geolocation) { toast.error(en ? uiCopy.u_a20fdb2dc2 : uiCopy.u_a20fdb2dc2); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition((p) => {
      setLocating(false);
      m.mutate({ data: { ...(placeId ? { place_id: placeId } : { reference_id: referenceId }), latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy, captured_at: new Date(Math.min(p.timestamp, Date.now())).toISOString(), nonce: crypto.randomUUID() } });
    }, (e) => { setLocating(false); toast.error(e.code === 1 ? (en ? uiCopy.u_1b024bf86c : uiCopy.u_1b024bf86c) : (en ? uiCopy.u_e4f9b27d7f : uiCopy.u_e4f9b27d7f)); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
  }
  const busy = locating || m.isPending;
  return <Button variant="outline" onClick={go} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <MapPinCheck />}{en ? "Check in" : uiCopy.u_48431e7fc6}</Button>;
}

/** Places near a consented fix that can be checked in; each tap still asks for confirmation and a fresh server-validated fix. */
export function NearbyCheckIns({ en, position }: { en: boolean; position: { latitude: number; longitude: number } }) {
 const uiCopy = useUiCopy();

  const fn = useServerFn(getNearbyCheckinPlaces);
  const q = useQuery({ queryKey: ["checkin-nearby", Math.round(position.latitude * 1000), Math.round(position.longitude * 1000)], queryFn: () => fn({ data: position }), staleTime: 60_000 });
  if (q.isPending) return <p aria-busy="true" className="muted-note">{en ? uiCopy.u_f8eb97b837 : uiCopy.u_f8eb97b837}</p>;
  if (q.isError || !q.data.length) return <p className="muted-note">{en ? uiCopy.u_38989e9772 : uiCopy.u_38989e9772}</p>;
  return <ul className="explorer-list">{q.data.map((p) => { const name = en ? p.name : p.name_vi || p.name; return <li key={p.key}><div className="explorer-ref"><MapPinCheck size={16} /><span className="min-w-0 truncate">{name}{p.source_url && <> · <a className="text-xs text-primary" href={p.source_url} target="_blank" rel="noopener noreferrer">{en ? uiCopy.u_051ef4d51a : uiCopy.u_051ef4d51a}</a></>}</span><small>{p.distance}{uiCopy.u_6b0d31c0d5}</small></div><div className="mt-1"><CheckInButton placeId={p.place_id} referenceId={p.reference_id} en={en} label={name} /></div></li>; })}</ul>;
}
