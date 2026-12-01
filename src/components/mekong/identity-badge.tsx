import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { explorerRanks } from "@/lib/mekong/explorer";
import { RankEmblem, FounderCrown, rankTheme } from "./rank-emblem";
import { identityOf, type Identity, type IdentityRow } from "@/lib/mekong/identity";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useMekong } from "./context";

// Batch identity lookups from many cards into one request.
let pending: { ids: Set<string>; waiters: Map<string, ((r: IdentityRow | null) => void)[]> } | null = null;
function loadIdentity(id: string) {
  return new Promise<IdentityRow | null>(resolve => {
    if (!pending) {
      pending = { ids: new Set(), waiters: new Map() };
      setTimeout(async () => {
        const batch = pending; pending = null;
        if (!batch) return;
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
  const q = useQuery({ queryKey: ["identity", userId], queryFn: () => userId ? loadIdentity(userId) : Promise.resolve(null), enabled: !!userId, staleTime: 600000, retry: false });
  return q.data === undefined ? null : identityOf(q.data);
}

export function IdentityCorner({ identity }: { identity: Identity | null }) {
  if (!identity) return null;
  if (identity.kind === "business") return <span className="identity-corner business" aria-hidden="true"><Building2 size={10}/></span>;
  return identity.kind === "founder" ? <span className="identity-avatar-crown"><FounderCrown/></span> : null;
}
export function rankLabel(identity: Identity, en: boolean) {
  return identity.kind === "founder" ? (en ? UI_COPY.en.u_d771825cf4 : UI_COPY.vi.u_d771825cf4) : identity.kind === "business" ? (en ? UI_COPY.en.u_fc8e01b13b : UI_COPY.vi.u_fc8e01b13b) : en ? identity.rank.rank.en : identity.rank.rank.vi;
}
/** Small inline emblem next to a name (cards, comments). */
export function IdentityInline({ identity }: { identity: Identity | null }) {
  const { language } = useMekong(), en = language === "en";
  if (!identity) return null;
  return <span className="identity-inline" title={rankLabel(identity, en)} aria-label={rankLabel(identity, en)}>
    {identity.kind === "business" ? <Building2 size={13}/> : <><RankEmblem index={identity.level} size={16} en={en}/></>}
  </span>;
}
/** Profile chip under the name, progress on own profile and a rank sheet. */
export function IdentityChip({ identity, own = false, part = "all" }: { identity: Identity | null; own?: boolean; part?: "all" | "chip" | "extras" }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en", [open, setOpen] = useState(false);
  if (!identity) return null;
  const chip = part !== "extras", extras = part !== "chip";
  if (identity.kind === "founder") return chip ? <span className="identity-chip founder"><FounderCrown en={en}/>{en ? uiCopy.u_d771825cf4 : uiCopy.u_d771825cf4}</span> : null;
  if (identity.kind === "business") return chip && !extras ? <span className="identity-chip business"><Building2 size={14}/>{en ? uiCopy.u_fc8e01b13b : uiCopy.u_fc8e01b13b}<Check size={13}/></span> : <div className="grid gap-1">
    {chip && <span className="identity-chip business"><Building2 size={14}/>{en ? uiCopy.u_fc8e01b13b : uiCopy.u_fc8e01b13b}<Check size={13}/></span>}
    {extras && <p className="identity-business-row"><strong>{en ? uiCopy.u_42d662171e : uiCopy.u_42d662171e}:</strong> {identity.businesses.map((b, i) => <span key={b.id}>{i > 0 && ", "}<Link to="/places/$id" params={{ id: b.id }}>{en ? b.name : (b.name_vi || b.name)}</Link></span>)}</p>}
  </div>;
  const { rank, next, remaining, percent } = identity.rank;
  if (part === "extras") return own && next ? <div className="identity-progress"><div className="identity-bar"><span style={{ width: `${Math.max(3, percent)}%` }}/></div><small>{en ? formatUi(uiCopy.u_c5b5b3b71a, [remaining, next.en]) : formatUi(uiCopy.u_c5b5b3b71a, [remaining, next.vi])}</small></div> : null;
  return <div className={part === "chip" ? "contents" : "grid gap-1"}>
    <Button variant="ghost" type="button" className="identity-chip" onClick={() => setOpen(true)}><RankEmblem index={identity.level} size={18} en={en}/>{en ? rank.en : rank.vi}</Button>
    {part === "all" && own && next && <div className="identity-progress"><div className="identity-bar"><span style={{ width: `${Math.max(3, percent)}%` }}/></div><small>{en ? formatUi(uiCopy.u_c5b5b3b71a, [remaining, next.en]) : formatUi(uiCopy.u_c5b5b3b71a, [remaining, next.vi])}</small></div>}
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
      <SheetHeader><SheetTitle>{en ? uiCopy.u_749357f4f1 : uiCopy.u_749357f4f1}</SheetTitle><SheetDescription>{en ? uiCopy.u_6913628297 : uiCopy.u_6913628297}</SheetDescription></SheetHeader>
      <ol className="identity-ranks">{explorerRanks.map((r, i) => <li key={r.min} aria-current={i === identity.level || undefined}><RankEmblem index={i} size={32} en={en}/><span><strong>{en ? r.en : r.vi}</strong><small>{r.min}{uiCopy.u_94c0fbc3a9}</small><small>{en ? r.descriptionEn : r.description}</small></span></li>)}</ol>
    </SheetContent></Sheet>
  </div>;
}
export function ProfileAvatarIdentity({identity,children}:{identity:Identity|null;children:React.ReactNode}) {
 const uiCopy = useUiCopy();

 const {language}=useMekong();
 return <div className="profile-avatar-row"><span className={`profile-avatar-frame ${identity?.kind==="founder"?"is-founder":""}`} style={identity?.kind!=="business"&&identity?rankTheme(identity.level):undefined}>{children}{identity?.kind==="founder"&&<span className="profile-avatar-crown"><FounderCrown profile en={language==="en"}/></span>}</span>{identity?.kind==="founder"&&<span className="profile-founder-label pf-founder-text">{language==="en"?uiCopy.u_d771825cf4:uiCopy.u_d771825cf4}</span>}</div>;
}
export function UserIdentityCorner({userId}:{userId:string|null|undefined}) {return <IdentityCorner identity={useIdentity(userId)}/>;}
export function UserIdentityInline({ userId }: { userId: string | null | undefined }) { return <IdentityInline identity={useIdentity(userId)}/>; }

/** Profile name block: line 1 name + emblem (+ crown), line 2 @handle · roles. Never wraps. */
export function ProfileIdentityLines({ identity, name, handle, extra, own = false }: { identity: Identity | null; name: string; handle: string; extra?: React.ReactNode; own?: boolean }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en", [open, setOpen] = useState(false);
  const ranked = identity && identity.kind !== "business" ? identity : null;
  return <>
    <h1 className="pf-name-line"><span className="pf-name">{name}</span>

      {identity?.kind === "business" ? <span className="pf-line-icon business" role="img" aria-label={en ? uiCopy.u_fc8e01b13b : uiCopy.u_fc8e01b13b}><Building2 size={20}/><Check size={11} className="pf-bcheck"/></span>
        : ranked && <Button variant="ghost" type="button" className="pf-line-icon" onClick={() => setOpen(true)} aria-label={en ? formatUi(uiCopy.u_5a8d3b34ac, [ranked.rank.rank.en]) : formatUi(uiCopy.u_5a8d3b34ac, [ranked.rank.rank.vi])}><RankEmblem index={ranked.level} size={22} en={en}/></Button>}

      {extra}
    </h1>
    <p className="pf-handle-line" style={ranked ? rankTheme(ranked.level) : undefined}><span className="pf-handle-text">@{handle}</span>

      {ranked && <><span aria-hidden="true">·</span><span className="pf-rank-text">{en ? ranked.rank.rank.en : ranked.rank.rank.vi}</span></>}
      {identity?.kind === "business" && <><span aria-hidden="true">·</span><span className="pf-rank-text">{en ? uiCopy.u_fc8e01b13b : uiCopy.u_fc8e01b13b}</span></>}
    </p>
    {own && ranked?.rank.next && <div className="identity-progress"><div className="identity-bar"><span style={{ width: `${Math.max(3, ranked.rank.percent)}%` }}/></div><small>{en ? formatUi(uiCopy.u_c5b5b3b71a, [ranked.rank.remaining, ranked.rank.next.en]) : formatUi(uiCopy.u_c5b5b3b71a, [ranked.rank.remaining, ranked.rank.next.vi])}</small></div>}
    {identity?.kind === "business" && <IdentityChip identity={identity} part="extras"/>}
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
      <SheetHeader><SheetTitle>{en ? uiCopy.u_749357f4f1 : uiCopy.u_749357f4f1}</SheetTitle><SheetDescription>{en ? uiCopy.u_80b7807b6c : uiCopy.u_80b7807b6c}</SheetDescription></SheetHeader>
      <ol className="identity-ranks">{explorerRanks.map((r, i) => <li key={r.min} aria-current={(ranked && i === ranked.level) || undefined}><RankEmblem index={i} size={32} en={en}/><span><strong>{en ? r.en : r.vi}</strong><small>{r.min}{uiCopy.u_94c0fbc3a9}</small><small>{en ? r.descriptionEn : r.description}</small></span></li>)}</ol>
    </SheetContent></Sheet>
  </>;
}
