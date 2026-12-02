import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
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
/** One name/badge/rank row; identity always comes from the existing batched public projection. */
export function MemberIdentity({ name, userId, identity: supplied, onRankOpen, badgeOnly = false }: { name: string | null | undefined; userId?: string | null | undefined; identity?: Identity | null; onRankOpen?: () => void; badgeOnly?: boolean }) {
  const fetched = useIdentity(supplied === undefined ? userId : null), identity = supplied === undefined ? fetched : supplied;
  const { language } = useMekong(), en = language === "en";
  const ranked = identity && identity.kind !== "business" ? identity : null;
  const label = identity ? ranked ? en ? ranked.rank.rank.en : ranked.rank.rank.vi : rankLabel(identity, en) : "";
  const badge = identity && <span className="member-identity-badge">{ranked ? <RankEmblem index={ranked.level} size={16} en={en}/> : <Building2 size={16}/>}</span>;
  return <span className="member-identity" style={ranked ? rankTheme(ranked.level) : undefined}>
    <span className="member-identity-name" title={name ?? undefined}>{name}</span>
    {identity && <>{onRankOpen ? <Button type="button" variant="ghost" size="icon" className="member-identity-rank-button" aria-label={label} onClick={onRankOpen}>{badge}</Button> : badge}{!badgeOnly && <span className="member-identity-rank" title={label}>{label}</span>}</>}
  </span>;
}
export function ProfileAvatarIdentity({identity,children}:{identity:Identity|null;children:React.ReactNode}) {
 const uiCopy = useUiCopy();

 const {language}=useMekong();
 return <div className="profile-avatar-row"><span className={`profile-avatar-frame ${identity?.kind==="founder"?"is-founder":""}`} style={identity?.kind!=="business"&&identity?rankTheme(identity.level):undefined}>{children}{identity?.kind==="founder"&&<span className="profile-avatar-crown"><FounderCrown profile en={language==="en"}/></span>}</span>{identity?.kind==="founder"&&<span className="profile-founder-label pf-founder-text">{language==="en"?uiCopy.u_d771825cf4:uiCopy.u_d771825cf4}</span>}</div>;
}
export function UserIdentityCorner({userId}:{userId:string|null|undefined}) {return <IdentityCorner identity={useIdentity(userId)}/>;}

/** Profile name block: line 1 name + emblem (+ crown), line 2 @handle · roles. Never wraps. */
export function ProfileIdentityLines({ identity, name, handle, extra, own = false }: { identity: Identity | null; name: string; handle: string; extra?: React.ReactNode; own?: boolean }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en", [open, setOpen] = useState(false);
  const ranked = identity && identity.kind !== "business" ? identity : null;
  return <>
    <h1 className="pf-name-line"><MemberIdentity name={name} identity={identity} {...(ranked ? { onRankOpen: () => setOpen(true) } : {})}/>
      {extra}
    </h1>
    <p className="pf-handle-line"><span className="pf-handle-text">@{handle}</span></p>
    {own && ranked?.rank.next && <div className="identity-progress"><div className="identity-bar"><span style={{ width: `${Math.max(3, ranked.rank.percent)}%` }}/></div><small>{en ? formatUi(uiCopy.u_c5b5b3b71a, [ranked.rank.remaining, ranked.rank.next.en]) : formatUi(uiCopy.u_c5b5b3b71a, [ranked.rank.remaining, ranked.rank.next.vi])}</small></div>}
    {identity?.kind === "business" && <p className="identity-business-row"><strong>{uiCopy.u_42d662171e}:</strong> {identity.businesses.map((b, i) => <span key={b.id}>{i > 0 && ", "}<Link to="/places/$id" params={{ id: b.id }}>{en ? b.name : (b.name_vi || b.name)}</Link></span>)}</p>}
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
      <SheetHeader><SheetTitle>{en ? uiCopy.u_749357f4f1 : uiCopy.u_749357f4f1}</SheetTitle><SheetDescription>{en ? uiCopy.u_80b7807b6c : uiCopy.u_80b7807b6c}</SheetDescription></SheetHeader>
      <ol className="identity-ranks">{explorerRanks.map((r, i) => <li key={r.min} aria-current={(ranked && i === ranked.level) || undefined}><RankEmblem index={i} size={32} en={en}/><span><strong>{en ? r.en : r.vi}</strong><small>{r.min}{uiCopy.u_94c0fbc3a9}</small><small>{en ? r.descriptionEn : r.description}</small></span></li>)}</ol>
    </SheetContent></Sheet>
  </>;
}
