import { MemberPhotoLightbox } from "@/components/mekong/member-photo-lightbox";
import { MemberShares } from "@/components/mekong/community-feed";
import { sc } from "@/lib/mekong/share-copy";
import { z } from "zod";
import { getOwnProfileMoment } from "@/lib/mekong/community-moment.functions";
import { notificationWords } from "@/lib/mekong/notification-target";
import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { PassportSheet } from "@/components/mekong/passport-sheet";
import { DisplayCurrencyRow } from "@/components/mekong/display-currency-row";
import { PiSignInButton } from "@/components/mekong/pi-signin";
import { ReuseSettings } from "@/components/mekong/reuse-settings";
import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Share2, Star, Heart, LogOut, BookOpen, Settings, ShieldCheck, Camera, ImagePlus, Lock, ChevronLeft, ChevronRight, UserRound, FileText } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMekong, usePrivateData } from "@/components/mekong/context";
import { PlaceCard, EmptyMoments } from "@/components/mekong/places";
import { MomentCard } from "@/components/mekong/moment-card";
import { MyCommentReviews } from "@/components/mekong/moderation-notice";
import { supabase } from "@/integrations/supabase/client";
import { saveProfile, setProfilePhoto } from "@/lib/mekong/data.functions";
import { profileSchema } from "@/lib/mekong/validation";
import { rankProgress, verifiedStampAllowed } from "@/lib/mekong/passport";
import { useMyPassport, usePassportIdentities } from "@/components/mekong/use-passport";
import { Avatar } from "@/components/mekong/avatar";
import { PhotoCropper } from "@/components/mekong/photo-cropper";
import { useProfileExtras } from "@/components/mekong/use-profile-extras";
import { MemberRewards } from "@/components/mekong/member-rewards";
import { RewardHistory } from "@/components/mekong/reward-history";
import { AdminPagination } from "@/components/mekong/admin-pagination";
import { discoveryQuery } from "@/lib/mekong/queries";
import { pageHead } from "@/lib/mekong/content";
import { LanguagePicker } from "@/components/mekong/language-picker";
import { ProfileSettingsList } from "@/components/mekong/profile-settings-list";
import { NotificationSettings } from "@/components/mekong/notification-settings";
import { endAccountSession } from "@/lib/mekong/session-hygiene";
import { ExplorerChip, ExplorerPassport, useMyExplorer } from "@/components/mekong/explorer";
import { CountryField } from "@/components/mekong/country-select";
import { CountryFlag } from "@/components/mekong/country-flag";
import { countryFromProfile, countryName } from "@/lib/mekong/countries";
import { useIdentity, ProfileIdentityLines, ProfileAvatarIdentity, MemberIdentity } from "@/components/mekong/identity-badge";
import { rankTheme } from "@/components/mekong/rank-emblem";
import { ShareSheet } from "@/components/mekong/share-sheet";
import { siteUrl } from "@/lib/mekong/site-url";
import { explorerSummary } from "@/lib/mekong/explorer";
import {ProfileCoverEditor} from "@/components/mekong/profile-cover-editor";
export const Route = createFileRoute("/profile")({
  validateSearch:z.object({moment:z.uuid().optional(),comment:z.uuid().optional(),settings:z.string().optional(),view:z.string().optional(),tab:z.enum(["share","posts","feedback"]).optional()}),
  head: () =>
    pageHead(
      "Your Mekong Profile",
      "Your moments, photos, videos and reviews, with private account and travel settings.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(discoveryQuery),
  component: Profile,
});
function Profile() {
 const uiCopy = useUiCopy();

  const secureUpload = useSecureUpload();
  const navigate = Route.useNavigate();
  const { t, user, ready, language, setLanguage } = useMekong();
  const privateData = usePrivateData(),focused=Route.useSearch(),ownFn=useServerFn(getOwnProfileMoment);
  const ownMoment=useQuery({queryKey:["private","focused-moment",user?.id,focused.moment],queryFn:()=>ownFn({data:focused.moment??""}),enabled:!!user&&!!focused.moment,retry:false});
  const { data: discovery } = useSuspenseQuery(discoveryQuery);
  const myIdentity = useIdentity(user?.id);
  const [tab, setTab] = useState<string>(focused.tab ?? "share");
  const [historyPage, setHistoryPage] = useState(0);
  const [settings, setSettings] = useState<string | null>(null);
  const [countryChanged,setCountryChanged]=useState(false);
  useEffect(()=>{if(settings==="edit"||settings==="currency")setCountryChanged(false);},[settings]);
  const [viewing, setViewing] = useState<string | null>(null);
  useEffect(()=>{if(focused.moment)setViewing(focused.moment);},[focused.moment]);
  const [bioOpen, setBioOpen] = useState(false), [shareOpen, setShareOpen] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search), legacy = params.get("settings") ?? params.get("view");
    if (legacy === "saved" || legacy === "favorites" || legacy === "quotes") { void navigate({to: "/journey", search: {view: legacy}, replace: true}); }
    else if (legacy === "currency") setSettings("currency");
    else if (legacy === "edit") setSettings("edit");
    else if (legacy === "1") setSettings("menu");
  }, [navigate]);
  const client = useQueryClient();
  const save = useServerFn(saveProfile);
  const mutation = useMutation({
    mutationFn: (form: FormData) =>
      save({
        data: {...profileSchema.parse({
          username: form.get("username"),
          ...(form.has("handle")?{handle:form.get("handle")}:{}),
          is_private: form.get("is_private") === "on",
          country: form.get("country"),
          bio: form.get("bio"),
          language,
        }),country_changed:countryChanged},
      }),
    onSuccess: () => {
      setSettings("menu");
      client.invalidateQueries({ queryKey: ["private"] });
      toast.success(language === "en" ? uiCopy.u_1ac1258d73 : uiCopy.u_1ac1258d73);
    },
    onError: (e) => toast.error(e.message),
  });
  const extras = useProfileExtras();
  const passport = useMyPassport(historyPage);
  const identity = usePassportIdentities([user?.id]);
  const explorer = useMyExplorer(!!user);
  const photoFn = useServerFn(setProfilePhoto);
  const [cropping, setCropping] = useState<{ kind: "avatar" | "cover"; src: string } | null>(null);
  const upload = useMutation({
    mutationFn: async ({ kind, blob }: { kind: "avatar" | "cover"; blob: Blob }) => {
      if (!user || !privateData.data) throw new Error(uiCopy.u_e5b963ae85);
      const path = `${user.id}/${kind}-${Date.now()}.jpg`;
      const up = await secureUpload("profile-media", path, blob, { contentType: "image/jpeg" });
      if (up.error) throw new Error(up.error.message);
      const old = privateData.data.profile[kind === "avatar" ? "avatar_path" : "cover_path"];
      try {
        await photoFn({ data: { kind, path } });
      } catch (e) {
        await supabase.storage.from("profile-media").remove([path]);
        throw e;
      }
      if (old && old.startsWith(`${user.id}/`))
        await supabase.storage.from("profile-media").remove([old]);
    },
    onSuccess: () => {
      setCropping(null);
      client.invalidateQueries({ queryKey: ["private"] });
      client.invalidateQueries({ queryKey: ["discovery"] });
      toast.success(language === "en" ? uiCopy.u_40ee234395 : uiCopy.u_40ee234395);
    },
    onError: (e) => toast.error(e.message),
  });
  function pickPhoto(kind: "avatar" | "cover", file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10_000_000) {
      toast.error(language === "en" ? uiCopy.u_6ff738b626 : uiCopy.u_6ff738b626);
      return;
    }
    setCropping({ kind, src: URL.createObjectURL(file) });
  }
  if (!ready) return <div className="page-width py-16">{t.loading}</div>;
  if (!user)
    return (
      <div className="page-width">
        <div className="auth-layout">
          <BookOpen size={40} className="mx-auto text-primary mb-5" />
          <h1>{t.profileTitle}</h1>
          <p>{t.passportCopy}</p>
          <PiSignInButton/>
        </div>
        <ProfileSettingsList/>
      </div>
    );
  if (privateData.isError)
    return (
      <div className="page-width py-16">
        <p>{privateData.error.message}</p>
        <Button onClick={() => privateData.refetch()}>
          {language === "en" ? uiCopy.u_e353f2f3d3 : uiCopy.u_e353f2f3d3}
        </Button>
      </div>
    );
  if (!privateData.data) return <div className="page-width py-16">{t.loading}</div>;
  const { profile, posts, favorites, isAdmin } = privateData.data;
  const lifetime = passport.data?.lifetime ?? 0;
  const progress = passport.data?.ranks.length ? rankProgress(lifetime, passport.data.ranks) : null;
  const rank = progress?.rank;
  const badges = identity.data?.[profile.id]?.badges ?? [];
  const stampPosts = posts.filter(verifiedStampAllowed);
  const stampPlaces = [...new Map(stampPosts.map((p) => [p.place_id, p])).values()];
  const shown = tab === "feedback" ? posts.filter((p) => p.is_feedback) : posts;
  const explored = explorerSummary(explorer.data?.checkins ?? []).places;
  const showRewards = explorer.data?.showRewards === true;
  const ex = extras.data;
  const en = language === "en";
  const favoritePlaces = discovery.places.filter((p) => favorites.some((f) => f.place_id === p.id));
  const piName = profile.pi_username;
  const countryCode = countryFromProfile(profile.country ?? "");
  const drafts = posts.filter((p) => p.is_draft);
  const published = posts.filter((p) => !p.is_draft);
  const momentsShown = published.filter((p) => !p.is_feedback && !p.is_share);
  const reviews = published.filter((p) => p.is_feedback);

  async function signOut() {
    if (!window.confirm(en ? uiCopy.u_01ce191014 : uiCopy.u_01ce191014)) return;
    try { await endAccountSession({ cancelQueries: () => client.cancelQueries(), clear: () => client.clear(), signOut: scope => supabase.auth.signOut({ scope }), navigate: () => navigate({ to: "/auth", replace: true }) }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Sign-out unavailable."); }
  }
  return (
    <div className="profile-page fade-in" style={myIdentity?.kind === "individual" ? rankTheme(myIdentity.level) : undefined}>
      <section className="pf-cover" style={ex?.coverUrl ? { backgroundImage: `url(${ex.coverUrl})` } : undefined}>
        <ProfileCoverEditor userId={user.id} en={en} hasCover={!!profile.cover_path}/>
      </section>
      <div className="pf-body">
        <ProfileAvatarIdentity identity={myIdentity}><label className="pf-avatar" title={en ? uiCopy.u_c42e10b2ca : uiCopy.u_c42e10b2ca}>
          <Avatar size="lg" name={profile.username} url={ex?.avatarUrl} frame={rank?.frame} />
          <span className="pf-avatar-badge"><Camera size={13} /></span>
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label={en ? uiCopy.u_c42e10b2ca : uiCopy.u_c42e10b2ca} onChange={(e) => { pickPhoto("avatar", e.target.files?.[0]); e.target.value = ""; }} />
        </label></ProfileAvatarIdentity>
        <div className="pf-identity">
          <ProfileIdentityLines identity={myIdentity} own name={profile.username} handle={piName ?? profile.handle} extra={<>{piName && <span className="pf-pi-badge" title={en ? uiCopy.u_2a41197422 : uiCopy.u_2a41197422}>{uiCopy.u_6c74ac9f72}</span>}{profile.is_private && <Lock size={14} className="shrink-0" aria-label={en ? uiCopy.u_01493cb16c : uiCopy.u_01493cb16c} />}</>} />
          {profile.bio && <p className={`pf-bio ${bioOpen ? "" : "line-clamp-3"}`}>{profile.bio}</p>}
          {profile.bio && profile.bio.length > 140 && <button type="button" className="pf-more" onClick={() => setBioOpen(o => !o)}>{bioOpen ? (en ? uiCopy.u_b123316808 : uiCopy.u_b123316808) : (en ? uiCopy.u_b773dc5ed8 : uiCopy.u_b773dc5ed8)}</button>}
          <div className="pf-chips">
            {profile.is_test && !piName && <span className="pf-chip">{en ? "Test account" : "Tài khoản thử nghiệm"}</span>}
            {profile.country && <span className="pf-chip">{countryCode && <CountryFlag code={countryCode} language={language} />}{countryCode ? countryName(countryCode, language) : profile.country}</span>}
            {badges.map((b) => <span key={b.id} className="rank-chip founding-badge">{en ? b.en : b.vi}</span>)}
          </div>
        </div>
        <div className="pf-stats">
          <button type="button" onClick={() => setTab("posts")}><strong>{momentsShown.length}</strong><small>{en ? uiCopy.u_edf80de3d7 : uiCopy.u_edf80de3d7}</small></button>
          <button type="button" onClick={() => setSettings("people")}><strong>{ex?.followers.length ?? 0}</strong><small>{en ? uiCopy.u_1de0df2510 : uiCopy.u_1de0df2510}</small></button>
          <button type="button" onClick={() => setSettings("people")}><strong>{ex?.following.length ?? 0}</strong><small>{en ? uiCopy.u_dc2aa53fbc : uiCopy.u_dc2aa53fbc}</small></button>
          <button type="button" onClick={() => setSettings("explorer")}><strong>{explored}</strong><small>{en ? uiCopy.u_c16ea6613a : uiCopy.u_c16ea6613a}</small></button>
        </div>
        {profile.account_type==="business" && !showRewards && <p className="text-sm text-muted-foreground my-3">{en?uiCopy.u_b4c1bfe463:uiCopy.u_b4c1bfe463}</p>}
      <div className="pf-actions">
          <Button variant="outline" className="flex-1" onClick={() => setSettings("edit")}>{en ? uiCopy.u_085de759b0 : uiCopy.u_085de759b0}</Button>
          <Button variant="outline" size="icon" aria-label={en ? uiCopy.u_1cb9508032 : uiCopy.u_1cb9508032} onClick={() => setShareOpen(true)}><Share2 /></Button>
          <ShareSheet open={shareOpen} onOpenChange={setShareOpen} url={siteUrl(`/u/${encodeURIComponent(profile.handle)}`)} title={profile.username} en={en} profileId={profile.id} />
          <Button variant="outline" size="icon" aria-label={en ? uiCopy.u_01f3f39ff2 : uiCopy.u_01f3f39ff2} onClick={() => setSettings("menu")}><Settings /></Button>
        </div>
      </div>
      {cropping && (
        <PhotoCropper
          src={cropping.src}
          aspect={cropping.kind === "avatar" ? 1 : 3}
          title={cropping.kind === "avatar" ? (en ? uiCopy.u_d6a89e4c82 : uiCopy.u_d6a89e4c82) : (en ? uiCopy.u_dc00d11693 : uiCopy.u_dc00d11693)}
          saveLabel={en ? uiCopy.u_2fc61371af : uiCopy.u_2fc61371af}
          busy={upload.isPending}
          onCancel={() => setCropping(null)}
          onSave={(blob) => upload.mutate({ kind: cropping.kind, blob })}
        />
      )}
      <Sheet open={settings !== null} onOpenChange={(open) => setSettings(open ? "menu" : null)}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="flex-row items-center gap-2 space-y-0">
            {settings !== "menu" && <Button variant="ghost" size="icon" aria-label={en ? uiCopy.u_8a09e03d20 : uiCopy.u_8a09e03d20} onClick={() => setSettings("menu")}><ChevronLeft /></Button>}
            <SheetTitle>{settings === "drafts" ? (en ? uiCopy.u_6971cc7442 : uiCopy.u_6971cc7442) : settings === "edit" || settings === "currency" ? (en ? uiCopy.u_b70d1e2772 : uiCopy.u_b70d1e2772) : settings === "sharing" ? (en ? uiCopy.u_15541185c5 : uiCopy.u_15541185c5) : settings === "notifications" ? (en ? uiCopy.u_5d6af377c2 : uiCopy.u_5d6af377c2) : settings === "explorer" ? "Mekong Passport" : settings === "passport" ? t.passport : settings === "history" ? (en?uiCopy.u_57832ad3e4:uiCopy.u_57832ad3e4) : settings === "rewards" ? (en?uiCopy.u_57aa6fd75c:uiCopy.u_57aa6fd75c) : settings === "stamps" ? t.stamps : settings === "favorites" ? t.favorites : settings === "saved" ? (en?uiCopy.u_58985892fb:uiCopy.u_58985892fb) : settings === "people" ? (en?uiCopy.u_1de0df2510:uiCopy.u_1de0df2510) : (en ? uiCopy.u_01f3f39ff2 : uiCopy.u_01f3f39ff2)}</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
          {settings === "menu" && <ProfileSettingsList profile={profile} onOpen={view => {if (view === "saved" || view === "favorites" || view === "quotes") {void navigate({to: "/journey", search: {view}});} else setSettings(view);}} onSignOut={signOut} showRewards={showRewards} />}
          {settings === "notifications" && <NotificationSettings />}
          {settings === "drafts" && (drafts.length ? drafts.map((p) => <MomentCard key={p.id} moment={p} />) : <p className="muted-note py-8">{en ? uiCopy.u_397c269be0 : uiCopy.u_397c269be0}</p>)}
          {settings === "sharing" && <ReuseSettings/>}
          {settings === "passport" && <PassportSheet en={en} name={profile.username} handle={piName ?? profile.handle} userId={profile.id} memberSince={user.created_at} avatarUrl={ex?.avatarUrl} identity={myIdentity} lifetime={lifetime} available={passport.data?.redeemable ?? 0} explored={explored} business={profile.account_type === "business" && !showRewards} stamps={stampPlaces.map(p => {
            const place = discovery.places.find(x => x.id === p.place_id);
            return {id: p.place_id ?? p.id, name: place ? (en ? place.name : place.name_vi || place.name) : p.business_name || (en ? uiCopy.u_2118164171 : uiCopy.u_2118164171), date: p.visit_date ?? p.created_at, country: place?.country_code ?? null};
          })}/>}
        {settings === "explorer" ? <ExplorerPassport en={en} /> : settings === "rewards" ? <MemberRewards en={en} redeemable={passport.data?.redeemable ?? 0} /> : settings === "stamps" ? (
          stampPlaces.length ? (
            <div className="stamp-grid">
              {stampPlaces.map((p) => {
                const place = discovery.places.find((x) => x.id === p.place_id);
                return (
                  <div key={p.place_id} className="passport-stamp">
                    <strong>{place ? (en ? place.name : place.name_vi) : p.business_name || (en ? uiCopy.u_2118164171 : uiCopy.u_2118164171)}</strong>
                    <small>{p.visit_date ?? new Date(p.created_at).toLocaleDateString(uiCopy.locale)}</small>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="muted-note py-8">{en ? uiCopy.u_ac41eedd9a : uiCopy.u_ac41eedd9a}</p>
          )
        ) : settings === "history" ? (
          passport.isPending ? <p aria-busy="true">{t.loading}</p> : passport.isError ? <p role="alert">{passport.error.message}</p> : <><RewardHistory rows={passport.data?.history ?? []} en={en} /><AdminPagination page={historyPage} total={passport.data?.historyTotal ?? 0} onPage={setHistoryPage} pending={passport.isFetching} /></>
        ) : settings === "saved" ? (
          ex?.savedPosts.length ? (
            ex.savedPosts.map((p) => <MomentCard key={p.id} moment={p} />)
          ) : (
            <p className="muted-note py-8">{en ? uiCopy.u_6e08d7fb76 : uiCopy.u_6e08d7fb76}</p>
          )
        ) : settings === "people" ? (
          <div className="people-grid">
            {(["followers", "following"] as const).map((k) => (
              <div key={k} className="form-panel">
                <h3>{k === "followers" ? (en ? uiCopy.u_1de0df2510 : uiCopy.u_1de0df2510) : (en ? uiCopy.u_dc2aa53fbc : uiCopy.u_dc2aa53fbc)}</h3>
                {(ex?.[k] ?? []).length ? (
                  ex?.[k].map((p) => (
                    <div key={p.id} className="person-row">
                      <Avatar name={p.username} />
                      <span className="min-w-0"><MemberIdentity name={p.username} userId={p.id}/> <em className="handle">@{p.handle}</em></span>
                    </div>
                  ))
                ) : (
                  <p className="muted-note">{en ? uiCopy.u_c9d150c32b : uiCopy.u_c9d150c32b}</p>
                )}
              </div>
            ))}
          </div>
        ) : settings === "favorites" ? (
          favoritePlaces.length ? (
            <div className="place-grid">{favoritePlaces.map(p => <PlaceCard key={p.id} place={p}/>)}</div>
          ) : <p className="muted-note py-8">{en ? uiCopy.u_273da737f8 : uiCopy.u_273da737f8}</p>
        ) : null}
          {(settings === "edit" || settings === "currency") && (
        <form
          className="grid gap-4 profile-edit-form"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(new FormData(e.currentTarget));
          }}
        >
          <div className="field-row">
            <div className="field">
              <label htmlFor="profile-name">{t.username}</label>
              <Input
                id="profile-name"
                name="username"
                defaultValue={profile.username}
                maxLength={60}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="country">{t.country}</label>
              <CountryField defaultValue={profile.country} name="country" language={language} label={t.country} required onChange={()=>setCountryChanged(true)}/>
              <DisplayCurrencyRow initiallyOpen={settings === "currency"} country={profile.country}/>
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="profile-handle">{en ? uiCopy.u_2bc7a98fa2 : uiCopy.u_2bc7a98fa2}</label>
              <Input id="profile-handle" {...(!piName?{name:"handle"}: {})} defaultValue={profile.handle} readOnly={!!piName} className={piName ? "bg-muted text-muted-foreground cursor-not-allowed" : undefined} {...(!piName?{minLength:3,maxLength:30,pattern:"[a-zA-Z0-9_.]{3,30}",required:true}:{})} />
              {piName ? <small className="flex items-center gap-1 text-muted-foreground"><ShieldCheck size={14} aria-hidden="true"/>π · {en ? "From your Pi account" : "Theo tài khoản Pi"}</small> : profile.is_test && <small className="text-muted-foreground">{en ? "Test account" : "Tài khoản thử nghiệm"}</small>}
            </div>
            <label className="privacy-toggle">
              <input type="checkbox" name="is_private" defaultChecked={profile.is_private} />
              <span>{en ? uiCopy.u_b8cc27cc21 : uiCopy.u_b8cc27cc21}</span>
            </label>
          </div>
          <div className="field">
            <label htmlFor="bio">{t.bio}</label>
            <Textarea id="bio" name="bio" defaultValue={profile.bio} maxLength={500} />
          </div>
          <div className="grid gap-4">
            <LanguagePicker interfaceOnly value={language} onChange={l=>{if(l==="vi"||l==="en")setLanguage(l);}} label={en?uiCopy.u_ccca28a6d8:uiCopy.u_ccca28a6d8}/>
            <Button disabled={mutation.isPending}>{t.saveProfile}</Button>
          </div>
        </form>
          )}
          </div>
        </SheetContent>
      </Sheet>
      <section className="pf-content">
        <div className="pf-tabs" role="tablist" aria-label={en ? uiCopy.u_5ab5b2faa9 : uiCopy.u_5ab5b2faa9}>
          {([["share", sc(en, "s_5a95a425")], ["posts", en ? uiCopy.u_edf80de3d7 : uiCopy.u_edf80de3d7], ["feedback", en ? uiCopy.u_d0170783fe : uiCopy.u_d0170783fe]] as const).map(([id, label]) => <button type="button" role="tab" aria-selected={tab === id} key={id} onClick={() => setTab(id)}>{label}</button>)}
        </div>
        {tab === "share" && user && <div role="tabpanel"><MemberShares userId={user.id} own/></div>}
        {tab === "posts" && <div role="tabpanel">
          {drafts.length > 0 && <button type="button" className="pf-drafts-pill" onClick={() => setSettings("drafts")}><FileText size={14} />{en ? formatUi(uiCopy.u_a0e1f3fad3, [drafts.length]) : formatUi(uiCopy.u_a0e1f3fad3, [drafts.length])}</button>}
          {momentsShown.length ? <div className="pf-grid">{momentsShown.map((p) => <MomentCard key={p.id} moment={p} profileTile onOpen={() => setViewing(p.id)} />)}</div>
            : <PfEmpty icon={<ImagePlus />} text={en ? uiCopy.u_45dc2a5c98 : uiCopy.u_45dc2a5c98} action={<Button asChild><Link to="/create">{en ? uiCopy.u_2607e8ea67 : uiCopy.u_2607e8ea67}</Link></Button>} />}
          <MyCommentReviews />
        </div>}
        {tab === "feedback" && <div role="tabpanel" className="pf-list">{reviews.length ? reviews.map((p) => <MomentCard key={p.id} moment={p} />) : <PfEmpty icon={<Star />} text={en ? uiCopy.u_57d898976c : uiCopy.u_57d898976c} action={<Button asChild variant="outline"><Link to="/" search={{ mode: "nearby" }}>{en ? uiCopy.u_c436d6a4f1 : uiCopy.u_c436d6a4f1}</Link></Button>} />}</div>}
      </section>
      {focused.comment ? <Sheet open={viewing !== null} onOpenChange={(o) => !o && setViewing(null)}>
        <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto">
          <SheetHeader><SheetTitle>{en ? uiCopy.u_edf80de3d7 : uiCopy.u_edf80de3d7}</SheetTitle></SheetHeader>
          {focused.moment===viewing&&ownMoment.isPending?<p role="status">{t.loading}</p>:(ownMoment.data?.post.id===viewing?[ownMoment.data.post]:posts.filter(p=>p.id===viewing)).map(p=><MomentCard key={p.id} moment={p} focusComment={focused.comment} {...(ownMoment.data?{avatars:ownMoment.data.avatars}:{})}/>)}{focused.moment===viewing&&ownMoment.data===null&&<p role="alert">{notificationWords[language].unavailable}</p>}
        </SheetContent>
      </Sheet> : <MemberPhotoLightbox posts={ownMoment.data?.post.id===viewing?[...posts.filter(p=>p.id!==viewing),ownMoment.data.post]:posts} selected={viewing} onSelect={setViewing} onClose={()=>setViewing(null)}/>}

    </div>
  );
}
function PfEmpty({ icon, text, action }: { icon: React.ReactNode; text: string; action: React.ReactNode }) {
  return <div className="pf-empty"><span aria-hidden="true">{icon}</span><p>{text}</p>{action}</div>;
}
