import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2, Check, Crown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { explorerRanks } from "@/lib/mekong/explorer";
import { identityOf, RANK_COLORS, type Identity, type IdentityRow } from "@/lib/mekong/identity";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useMekong } from "./context";

// Batch identity lookups from many cards into one request.
let pending: { ids: Set<string>; waiters: Map<string, ((r: IdentityRow | null) => void)[]> } | null = null;
function loadIdentity(id: string) {
  return new Promise<IdentityRow | null>(resolve => {
    if (!pending) {
      pending = { ids: new Set(), waiters: new Map() };
      setTimeout(async () => {
        const batch = pending!; pending = null;
        const ids = [...batch.ids];
        const rows = new Map<string, IdentityRow>();
        for (let i = 0; i < ids.length; i += 100) {
          const r = await supabase.rpc("public_identity_badges", { _ids: ids.slice(i, i + 100) });
          for (const row of (r.data ?? []) as IdentityRow[]) rows.set(row.user_id, row);
        }
        for (const [k, ws] of batch.waiters) ws.forEach(w => w(rows.get(k) ?? null));
      }, 15);
    }
    pending.ids.add(id); pending.waiters.set(id, [...(pending.waiters.get(id) ?? []), resolve]);
  });
}
export function useIdentity(userId: string | null | undefined) {
  const q = useQuery({ queryKey: ["identity", userId], queryFn: () => loadIdentity(userId!), enabled: !!userId, staleTime: 600000, retry: false });
  return q.data === undefined ? null : identityOf(q.data);
}

/** Compass emblem; colour rises with rank level. */
export function RankEmblem({ level, size = 16 }: { level: number; size?: number }) {
  const [a, b] = RANK_COLORS[Math.min(Math.max(level, 0), 6)]!, id = `rk${level}`;
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="rank-emblem">
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={b}/><stop offset="1" stopColor={a}/></linearGradient></defs>
    <circle cx="12" cy="12" r="11" fill={`url(#${id})`} stroke="#fff" strokeWidth="1.5"/>
    <path d="M12 4.5l2.2 7.5L12 19.5 9.8 12z" fill="#fff" opacity=".95"/><path d="M12 4.5l2.2 7.5H9.8z" fill={a}/>
    {level >= 4 && <circle cx="12" cy="12" r="8.5" fill="none" stroke="#fff" strokeWidth=".8" strokeDasharray={level >= 6 ? "1 1.2" : "2 2"}/>}
  </svg>;
}
export function IdentityCorner({ identity }: { identity: Identity | null }) {
  if (!identity) return null;
  if (identity.kind === "founder") return <span className="identity-corner founder" aria-hidden="true"><Crown size={10}/></span>;
  if (identity.kind === "business") return <span className="identity-corner business" aria-hidden="true"><Building2 size={10}/></span>;
  return <span className="identity-corner" aria-hidden="true"><RankEmblem level={identity.level} size={16}/></span>;
}
export function rankLabel(identity: Identity, en: boolean) {
  return identity.kind === "founder" ? (en ? "Founder" : "Nhà sáng lập") : identity.kind === "business" ? (en ? "Verified business" : "Doanh nghiệp đã xác minh") : en ? identity.rank.rank.en : identity.rank.rank.vi;
}
/** Small inline emblem next to a name (cards, comments). */
export function IdentityInline({ identity }: { identity: Identity | null }) {
  const { language } = useMekong(), en = language === "en";
  if (!identity) return null;
  return <span className="identity-inline" title={rankLabel(identity, en)} aria-label={rankLabel(identity, en)}>
    {identity.kind === "founder" ? <Crown size={13}/> : identity.kind === "business" ? <Building2 size={13}/> : <RankEmblem level={identity.level} size={14}/>}
  </span>;
}
/** Profile chip under the name, progress on own profile and a rank sheet. */
export function IdentityChip({ identity, own = false }: { identity: Identity | null; own?: boolean }) {
  const { language } = useMekong(), en = language === "en", [open, setOpen] = useState(false);
  if (!identity) return null;
  if (identity.kind === "founder") return <span className="identity-chip founder"><Crown size={14}/>{en ? "Founder" : "Nhà sáng lập"}</span>;
  if (identity.kind === "business") return <div className="grid gap-1">
    <span className="identity-chip business"><Building2 size={14}/>{en ? "Verified business" : "Doanh nghiệp đã xác minh"}<Check size={13}/></span>
    <p className="identity-business-row"><strong>{en ? "Business" : "Doanh nghiệp"}:</strong> {identity.businesses.map((b, i) => <span key={b.id}>{i > 0 && ", "}<Link to="/places/$id" params={{ id: b.id }}>{en ? b.name : (b.name_vi || b.name)}</Link></span>)}</p>
  </div>;
  const { rank, next, remaining, percent } = identity.rank;
  return <div className="grid gap-1">
    <button type="button" className="identity-chip" onClick={() => setOpen(true)}><RankEmblem level={identity.level}/>{en ? rank.en : rank.vi}</button>
    {own && next && <div className="identity-progress"><div className="identity-bar"><span style={{ width: `${Math.max(3, percent)}%` }}/></div><small>{en ? `${remaining} more check-ins to reach ${next.en}` : `Còn ${remaining} check-in nữa để lên ${next.vi}`}</small></div>}
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
      <SheetHeader><SheetTitle>{en ? "Explorer ranks" : "Cấp bậc thám hiểm"}</SheetTitle><SheetDescription>{en ? "Each verified check-in at a different place counts once. Check in on site from the arrival prompt or a place page." : "Mỗi lần check-in đã xác minh tại một địa điểm khác nhau được tính một lần. Check-in tại chỗ từ thông báo khi đến nơi hoặc trang địa điểm."}</SheetDescription></SheetHeader>
      <ol className="identity-ranks">{explorerRanks.map((r, i) => <li key={r.min} aria-current={i === identity.level || undefined}><RankEmblem level={i} size={22}/><span><strong>{en ? r.en : r.vi}</strong><small>{r.min} check-in</small></span></li>)}</ol>
    </SheetContent></Sheet>
  </div>;
}
export function UserIdentityInline({ userId }: { userId: string | null | undefined }) { return <IdentityInline identity={useIdentity(userId)}/>; }
