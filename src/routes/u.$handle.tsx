import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useIdentity, IdentityCorner, ProfileIdentityLines, ProfileAvatarIdentity } from "@/components/mekong/identity-badge";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useQuery, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ArrowLeft, Share2, UserPlus, UserCheck, ImagePlus, Star, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/mekong/avatar";
import { CountryFlag } from "@/components/mekong/country-flag";
import { MomentCard } from "@/components/mekong/moment-card";
import { useMekong } from "@/components/mekong/context";
import { useProfileExtras } from "@/components/mekong/use-profile-extras";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getPublicProfile, getMemberProfilePosts } from "@/lib/mekong/public-profile.functions";
import { toggleFollow } from "@/lib/mekong/data.functions";
import { rankTheme } from "@/components/mekong/rank-emblem";
import { ShareSheet } from "@/components/mekong/share-sheet";
import { siteUrl, PUBLISHED_ORIGIN } from "@/lib/mekong/site-url";
import { countryFromProfile, countryName } from "@/lib/mekong/countries";

function profileMeta(p: { username: string; handle: string; bio?: string | null; avatarUrl?: string | null }) {
  const title = `${p.username} (@${p.handle}) · MEKONG WORLD`, description = p.bio?.slice(0, 150) || "MEKONG WORLD explorer profile", url = `${PUBLISHED_ORIGIN}/u/${encodeURIComponent(p.handle)}`;
  return [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "profile" }, { property: "og:url", content: url },
    ...(p.avatarUrl ? [{ property: "og:image", content: p.avatarUrl }, { name: "twitter:image", content: p.avatarUrl }] : []), { name: "twitter:card", content: "summary" }];
}
const publicProfileQuery = (handle: string) => queryOptions({ queryKey: ["public-profile", handle.toLowerCase()], queryFn: () => getPublicProfile({ data: { handle } }), staleTime: 30_000 });

export const Route = createFileRoute("/u/$handle")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(publicProfileQuery(params.handle)),
  head: ({ loaderData, params }) => ({ meta: loaderData?.state === "ok"
    ? profileMeta(loaderData.profile)
     : [{ title: `@${params.handle} · MEKONG WORLD` }, { name: "description", content: "MEKONG WORLD member profile." }, {property:"og:title",content:`@${params.handle} · MEKONG WORLD`},{property:"og:description",content:"MEKONG WORLD member profile."},{property:"og:type",content:"profile"},{name:"twitter:card",content:"summary"}, { name: "robots", content: "noindex" }] }),
  component: PublicProfile,
  errorComponent: ({ error, reset }: ErrorComponentProps) => { const router = useRouter(); return <div className="page-width py-16"><p role="alert">{error instanceof Error ? error.message : UI_COPY.en.u_28cd41288f}</p><Button onClick={() => { void router.invalidate(); reset(); }}>{UI_COPY.vi.u_e353f2f3d3}</Button></div>; },
  notFoundComponent: () => <div className="page-width py-16"><p>{UI_COPY.vi.u_35ed9964d1}</p></div>,
});

function PublicProfile() {
 const uiCopy = useUiCopy();

  const { handle } = Route.useParams();
  const { data } = useSuspenseQuery(publicProfileQuery(handle));
  const { user, language } = useMekong(), en = language === "en", navigate = Route.useNavigate();
  const extras = useProfileExtras(), client = useQueryClient(), follow = useServerFn(toggleFollow);
  const [tab, setTab] = useState<"posts" | "feedback">("posts"), [viewing, setViewing] = useState<string | null>(null), [bioOpen, setBioOpen] = useState(false), [shareOpen, setShareOpen] = useState(false);
  const memberPostsFn=useServerFn(getMemberProfilePosts);
  const memberPosts=useQuery({queryKey:["private","visitor-profile",user?.id,data.state==="ok"?data.profile.id:null],enabled:!!user&&data.state==="ok",queryFn:()=>memberPostsFn({data:data.state==="ok"?data.profile.id:""}),retry:false});
  const own = data.state === "ok" && user?.id === data.profile.id;
  const identity = useIdentity(data.state === "ok" ? data.profile.id : null);
  useEffect(() => { if (own) void navigate({ to: "/profile", replace: true }); }, [own, navigate]);
  const following = data.state === "ok" && !!extras.data?.following.some(f => f.id === data.profile.id);
  const mutate = useMutation({ mutationFn: () => follow({ data: { user_id: data.state === "ok" ? data.profile.id : "", following } }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ["private"] }); void client.invalidateQueries({ queryKey: ["public-profile"] }); }, onError: e => toast.error(e.message) });
  if (data.state !== "ok") return <div className="profile-page"><div className="pf-empty"><span><Lock /></span><p>{data.state === "unavailable" ? (en ? uiCopy.u_2003b4a82d : uiCopy.u_2003b4a82d) : (en ? uiCopy.u_35ed9964d1 : uiCopy.u_35ed9964d1)}</p><Button asChild variant="outline"><Link to="/">{en ? uiCopy.u_738a4cd148 : uiCopy.u_738a4cd148}</Link></Button></div></div>;
  if(user&&(memberPosts.isPending||memberPosts.isError||memberPosts.data?.blocked))return <div className="page-width py-12" role={memberPosts.isError?"alert":"status"}>{memberPosts.isPending?"…":en?uiCopy.u_28cd41288f:uiCopy.u_28cd41288f}</div>;
  const moments=user?(memberPosts.data?.posts??[]).filter(p=>!p.is_feedback):data.moments,reviews=user?(memberPosts.data?.posts??[]).filter(p=>p.is_feedback):data.reviews;
  const p = data.profile, code = countryFromProfile(p.country ?? "");
  const list = tab === "posts" ? moments : reviews;

  return <div className="profile-page fade-in" style={identity?.kind === "individual" ? rankTheme(identity.level) : undefined}>
    
    <section className="pf-cover" style={p.coverUrl ? { backgroundImage: `url(${p.coverUrl})` } : undefined} />
    <div className="pf-body">
      <ProfileAvatarIdentity identity={identity}><div className="pf-avatar"><Avatar size="lg" name={p.username} url={p.avatarUrl ?? undefined}/></div></ProfileAvatarIdentity>
      <div className="pf-identity">
        <ProfileIdentityLines identity={identity} name={p.username} handle={p.handle} extra={p.piVerified && <span className="pf-pi-badge">{uiCopy.u_6c74ac9f72}</span>} />
        {p.bio && <p className={`pf-bio ${bioOpen ? "" : "line-clamp-3"}`}>{p.bio}</p>}
        {p.bio && p.bio.length > 140 && <button type="button" className="pf-more" onClick={() => setBioOpen(o => !o)}>{bioOpen ? (en ? uiCopy.u_b123316808 : uiCopy.u_b123316808) : (en ? uiCopy.u_b773dc5ed8 : uiCopy.u_b773dc5ed8)}</button>}
        {p.country && <div className="pf-chips"><span className="pf-chip">{code && <CountryFlag code={code} language={language} />}{code ? countryName(code, language) : p.country}</span></div>}
      </div>
      <div className="pf-stats">
        <div><strong>{moments.length}</strong><small>{en ? uiCopy.u_edf80de3d7 : uiCopy.u_edf80de3d7}</small></div>
        <div><strong>{data.stats.followers}</strong><small>{en ? uiCopy.u_1de0df2510 : uiCopy.u_1de0df2510}</small></div>
        <div><strong>{data.stats.following}</strong><small>{en ? uiCopy.u_dc2aa53fbc : uiCopy.u_dc2aa53fbc}</small></div>
        <div><strong>{data.stats.explorer}</strong><small>{en ? uiCopy.u_c16ea6613a : uiCopy.u_c16ea6613a}</small></div>
      </div>
      <div className="pf-actions">
        {user ? <Button className="flex-1" variant={following ? "secondary" : "default"} disabled={mutate.isPending} onClick={() => mutate.mutate()}>{following ? <UserCheck /> : <UserPlus />}{following ? (en ? uiCopy.u_dc2aa53fbc : uiCopy.u_dc2aa53fbc) : (en ? uiCopy.u_a54c812fce : uiCopy.u_a54c812fce)}</Button>
          : <Button asChild className="flex-1"><Link to="/auth">{en ? uiCopy.u_a54c812fce : uiCopy.u_a54c812fce}</Link></Button>}
        <Button variant="outline" size="icon" aria-label={en ? uiCopy.u_1cb9508032 : uiCopy.u_1cb9508032} onClick={() => setShareOpen(true)}><Share2 /></Button>
        <ShareSheet open={shareOpen} onOpenChange={setShareOpen} url={siteUrl(`/u/${encodeURIComponent(p.handle)}`)} title={p.username} en={en} profileId={p.id} />
      </div>
    </div>
    <section className="pf-content">
      <div className="pf-tabs pf-tabs-2" role="tablist">
        {([["posts", en ? uiCopy.u_edf80de3d7 : uiCopy.u_edf80de3d7], ["feedback", en ? uiCopy.u_d0170783fe : uiCopy.u_d0170783fe]] as const).map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{l}</button>)}
      </div>
      {list.length === 0 ? <div className="pf-empty"><span>{tab === "posts" ? <ImagePlus /> : <Star />}</span><p>{tab === "posts" ? (en ? uiCopy.u_2c56125963 : uiCopy.u_2c56125963) : (en ? uiCopy.u_7cd377c069 : uiCopy.u_7cd377c069)}</p></div>
        : tab === "posts" ? <div className="pf-grid">{list.map(m => <MomentCard key={m.id} moment={m} avatars={memberPosts.data?.avatars ?? {}} photoTile onOpen={() => setViewing(m.id)} />)}</div>
        : <div className="pf-list">{list.map(m => <MomentCard key={m.id} moment={m} avatars={memberPosts.data?.avatars ?? {}} />)}</div>}
    </section>
    <Sheet open={viewing !== null} onOpenChange={o => !o && setViewing(null)}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto"><SheetHeader><SheetTitle>{en ? uiCopy.u_edf80de3d7 : uiCopy.u_edf80de3d7}</SheetTitle></SheetHeader>
        {moments.filter(m => m.id === viewing).map(m => <MomentCard key={m.id} moment={m} avatars={memberPosts.data?.avatars ?? {}} />)}
      </SheetContent>
    </Sheet>
  </div>;
}
