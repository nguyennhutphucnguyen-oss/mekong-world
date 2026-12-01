import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Coins, MapPinCheck, Stamp, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { explorerRank, explorerRanks } from "@/lib/mekong/explorer";
import type { Identity } from "@/lib/mekong/identity";
import { Avatar } from "./avatar";
import { CountryFlag } from "./country-flag";
import { ProfileAvatarIdentity } from "./identity-badge";
import { RankEmblem, rankTheme } from "./rank-emblem";

type DestinationStamp = { id: string; name: string; date: string; country: string | null };
export function PassportSheet({ en, name, handle, userId, memberSince, avatarUrl, identity, lifetime, available, explored, stamps, business }: {
  en: boolean; name: string; handle: string; userId: string; memberSince: string;
  avatarUrl?: string | null | undefined; identity: Identity | null; lifetime: number; available: number;
  explored: number; stamps: DestinationStamp[]; business: boolean;
}) {
 const uiCopy = useUiCopy();

  const progress = explorerRank(explored), level = explorerRanks.indexOf(progress.rank);
  const date = (value: string) => { const d = new Date(value); return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString(uiCopy.locale); };
  return <div className="mekong-passport-sheet" style={rankTheme(level)}>
    <article className="mekong-passport-card">
      <p className="passport-foil">{uiCopy.u_e4486b3144}</p>
      <ProfileAvatarIdentity identity={identity}><span className="pf-avatar"><Avatar size="lg" name={name} url={avatarUrl}/></span></ProfileAvatarIdentity>
      <div className="passport-card-name"><strong title={name}>{name}</strong><RankEmblem index={level} size={24} en={en}/></div>
      <p className="passport-card-handle">@{handle}</p>
      <p className="passport-card-rank">{en ? progress.rank.en : progress.rank.vi}</p>
      <dl className="passport-card-details"><div><dt>{en ? uiCopy.u_8b9fdd944b : uiCopy.u_8b9fdd944b}</dt><dd>{date(memberSince)}</dd></div><div><dt>{en ? uiCopy.u_6733c6400d : uiCopy.u_6733c6400d}</dt><dd>{userId.slice(0, 8).toUpperCase()}</dd></div></dl>
    </article>
    <section className="passport-rank-progress" aria-label={en ? uiCopy.u_8e284aec90 : uiCopy.u_8e284aec90}>
      <div className="passport-rank-track"><RankEmblem index={level} size={35} en={en}/><div className="passport-progress-bar" role="progressbar" aria-valuenow={Math.round(progress.percent)} aria-valuemin={0} aria-valuemax={100} aria-label={en ? uiCopy.u_035f5b156a : uiCopy.u_035f5b156a}><span style={{width: `${progress.percent}%`}}/></div>{progress.next ? <RankEmblem index={level + 1} size={35} en={en}/> : <Stamp size={28}/>}</div>
      <p>{progress.next ? (en ? formatUi(uiCopy.u_0b6b527484, [progress.remaining, progress.next.en]) : formatUi(uiCopy.u_0b6b527484, [progress.remaining, progress.next.vi])) : (en ? uiCopy.u_89f1635fe1 : uiCopy.u_89f1635fe1)}</p>
    </section>
    <dl className="passport-balance-tiles">{[
      {icon: TrendingUp, value: lifetime, label: en ? uiCopy.u_41e870f175 : uiCopy.u_41e870f175},
      {icon: Coins, value: available, label: en ? uiCopy.u_17dbec768f : uiCopy.u_17dbec768f},
      {icon: Stamp, value: stamps.length, label: en ? uiCopy.u_7a37f23a6d : uiCopy.u_7a37f23a6d},
    ].map(({icon: Icon, value, label}) => <div key={label}><Icon size={19}/><dd>{value.toLocaleString(uiCopy.locale)}</dd><dt>{label}</dt></div>)}</dl>
    <section className="passport-destinations"><h3>{en ? uiCopy.u_7a37f23a6d : uiCopy.u_7a37f23a6d}</h3>
      {stamps.length ? <div className="passport-ink-grid">{stamps.map(s => <div className="passport-ink-stamp" key={s.id}>{s.country ? <CountryFlag code={s.country} language={en ? "en" : "vi"}/> : <Stamp size={25}/>}<strong title={s.name}>{s.name}</strong><time dateTime={s.date}>{date(s.date)}</time></div>)}</div> : <div className="passport-stamp-empty"><span className="passport-empty-seal"><Stamp size={32}/></span><p>{en ? uiCopy.u_6eceaf5c4a : uiCopy.u_6eceaf5c4a}</p><Button asChild variant="outline"><Link to="/create"><MapPinCheck/>{en ? "Check in now" : "Check-in ngay"}<ArrowRight size={16}/></Link></Button></div>}
    </section>
    <footer className="passport-sheet-note"><p>{en ? uiCopy.u_d29ab6ff4d : uiCopy.u_d29ab6ff4d}</p>{business && <p>{en ? uiCopy.u_b4c1bfe463 : uiCopy.u_b4c1bfe463}</p>}</footer>
  </div>;
}