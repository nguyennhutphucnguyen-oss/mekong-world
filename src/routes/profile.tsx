import { PiSignInButton } from "@/components/mekong/pi-signin";
import { ReuseSettings } from "@/components/mekong/reuse-settings";
import { useSecureUpload } from "@/components/mekong/use-secure-upload";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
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
import { endAccountSession } from "@/lib/mekong/session-hygiene";
import { ExplorerChip, ExplorerPassport, useMyExplorer } from "@/components/mekong/explorer";
import { CountryFlag } from "@/components/mekong/country-flag";
import { countryFromProfile, countryName } from "@/lib/mekong/countries";
import { useIdentity, IdentityInline, IdentityChip } from "@/components/mekong/identity-badge";
import { rankTheme } from "@/components/mekong/rank-emblem";
import { ShareSheet } from "@/components/mekong/share-sheet";
import { siteUrl } from "@/lib/mekong/site-url";
import { explorerSummary } from "@/lib/mekong/explorer";
export const Route = createFileRoute("/profile")({
  head: () =>
    pageHead(
      "Your Mekong Profile",
      "Your moments, photos, videos and reviews, with private account and travel settings.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(discoveryQuery),
  component: Profile,
});
function Profile() {
  const secureUpload = useSecureUpload();
  const navigate = Route.useNavigate();
  const { t, user, ready, language, preferredLanguage, setPreferredLanguage } = useMekong();
  const privateData = usePrivateData();
  const { data: discovery } = useSuspenseQuery(discoveryQuery);
  const myIdentity = useIdentity(user?.id);
  const [tab, setTab] = useState("posts");
  const [historyPage, setHistoryPage] = useState(0);
  const [settings, setSettings] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [bioOpen, setBioOpen] = useState(false), [shareOpen, setShareOpen] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("settings") === "1") setSettings("menu"); }, []);
  const client = useQueryClient();
  const save = useServerFn(saveProfile);
  const mutation = useMutation({
    mutationFn: (form: FormData) =>
      save({
        data: profileSchema.parse({
          username: form.get("username"),
          handle: form.get("handle"),
          is_private: form.get("is_private") === "on",
          country: form.get("country"),
          bio: form.get("bio"),
          language,
        }),
      }),
    onSuccess: () => {
      setSettings("menu");
      client.invalidateQueries({ queryKey: ["private"] });
      toast.success(language === "en" ? "Profile saved" : "Đã lưu hồ sơ");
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
      if (!user || !privateData.data) throw new Error("Sign in required");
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
      toast.success(language === "en" ? "Photo updated" : "Đã cập nhật ảnh");
    },
    onError: (e) => toast.error(e.message),
  });
  function pickPhoto(kind: "avatar" | "cover", file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10_000_000) {
      toast.error(language === "en" ? "Use a JPG, PNG or WebP under 10 MB" : "Dùng ảnh JPG, PNG hoặc WebP dưới 10 MB");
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
          {language === "en" ? "Try again" : "Thử lại"}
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
  const piName = typeof user.user_metadata?.["pi_username"] === "string" ? String(user.user_metadata["pi_username"]) : null;
  const countryCode = countryFromProfile(profile.country ?? "");
  const drafts = posts.filter((p) => p.is_draft);
  const published = posts.filter((p) => !p.is_draft);
  const momentsShown = published.filter((p) => !p.is_feedback);
  const reviews = published.filter((p) => p.is_feedback);

  async function signOut() {
    if (!window.confirm(en ? "Sign out of MEKONG WORLD?" : "Đăng xuất khỏi MEKONG WORLD?")) return;
    try { await endAccountSession({ cancelQueries: () => client.cancelQueries(), clear: () => client.clear(), signOut: scope => supabase.auth.signOut({ scope }), navigate: () => navigate({ to: "/auth", replace: true }) }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Sign-out unavailable."); }
  }
  return (
    <div className="profile-page fade-in" style={myIdentity?.kind === "individual" ? rankTheme(myIdentity.level) : undefined}>
      <section className="pf-cover" style={ex?.coverUrl ? { backgroundImage: `url(${ex.coverUrl})` } : undefined}>
        <label className="pf-cover-edit">
          <Camera size={15} /><span>{en ? "Cover" : "Ảnh bìa"}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label={en ? "Change cover photo" : "Đổi ảnh bìa"} onChange={(e) => { pickPhoto("cover", e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </section>
      <div className="pf-body">
        <label className="pf-avatar" title={en ? "Change profile photo" : "Đổi ảnh đại diện"}>
          <Avatar size="lg" name={profile.username} url={ex?.avatarUrl} frame={rank?.frame} />
          <span className="pf-avatar-badge"><Camera size={13} /></span>
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label={en ? "Change profile photo" : "Đổi ảnh đại diện"} onChange={(e) => { pickPhoto("avatar", e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <div className="pf-identity">
          <h1>{profile.username}<IdentityInline identity={myIdentity} />{piName && <span className="pf-pi-badge" title={en ? "Verified Pi identity" : "Danh tính Pi đã xác minh"}>Pi ✓</span>}</h1>
          <p className="pf-handle">@{piName ?? profile.handle} {profile.is_private && <Lock size={12} className="inline" />}</p>
          <IdentityChip identity={myIdentity} own />
          {profile.bio && <p className={`pf-bio ${bioOpen ? "" : "line-clamp-3"}`}>{profile.bio}</p>}
          {profile.bio && profile.bio.length > 140 && <button type="button" className="pf-more" onClick={() => setBioOpen(o => !o)}>{bioOpen ? (en ? "Less" : "Thu gọn") : (en ? "More" : "Xem thêm")}</button>}
          <div className="pf-chips">
            {profile.country && <span className="pf-chip">{countryCode && <CountryFlag code={countryCode} language={language} />}{countryCode ? countryName(countryCode, language) : profile.country}</span>}
            {badges.map((b) => <span key={b.id} className="rank-chip founding-badge">{en ? b.en : b.vi}</span>)}
          </div>
        </div>
        <div className="pf-stats">
          <button type="button" onClick={() => setTab("posts")}><strong>{momentsShown.length}</strong><small>{en ? "Moments" : "Khoảnh khắc"}</small></button>
          <button type="button" onClick={() => setSettings("people")}><strong>{ex?.followers.length ?? 0}</strong><small>{en ? "Followers" : "Người theo dõi"}</small></button>
          <button type="button" onClick={() => setSettings("people")}><strong>{ex?.following.length ?? 0}</strong><small>{en ? "Following" : "Đang theo dõi"}</small></button>
          <button type="button" onClick={() => setSettings("explorer")}><strong>{explored}</strong><small>{en ? "Explorer" : "Điểm thám hiểm"}</small></button>
        </div>
        <div className="pf-actions">
          <Button variant="outline" className="flex-1" onClick={() => setSettings("edit")}>{en ? "Edit profile" : "Chỉnh sửa hồ sơ"}</Button>
          <Button variant="outline" size="icon" aria-label={en ? "Share" : "Chia sẻ"} onClick={() => setShareOpen(true)}><Share2 /></Button>
          <ShareSheet open={shareOpen} onOpenChange={setShareOpen} url={siteUrl(`/u/${encodeURIComponent(profile.handle)}`)} title={profile.username} en={en} />
          <Button variant="outline" size="icon" aria-label={en ? "Settings" : "Cài đặt"} onClick={() => setSettings("menu")}><Settings /></Button>
        </div>
      </div>
      {cropping && (
        <PhotoCropper
          src={cropping.src}
          aspect={cropping.kind === "avatar" ? 1 : 3}
          title={cropping.kind === "avatar" ? (en ? "Crop profile photo" : "Cắt ảnh đại diện") : (en ? "Crop cover photo" : "Cắt ảnh bìa")}
          saveLabel={en ? "Save photo" : "Lưu ảnh"}
          busy={upload.isPending}
          onCancel={() => setCropping(null)}
          onSave={(blob) => upload.mutate({ kind: cropping.kind, blob })}
        />
      )}
      <Sheet open={settings !== null} onOpenChange={(open) => setSettings(open ? "menu" : null)}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="flex-row items-center gap-2 space-y-0">
            {settings !== "menu" && <Button variant="ghost" size="icon" aria-label={en ? "Back" : "Quay lại"} onClick={() => setSettings("menu")}><ChevronLeft /></Button>}
            <SheetTitle>{settings === "drafts" ? (en ? "Drafts" : "Bản nháp") : settings === "edit" ? t.edit : settings === "sharing" ? (en ? "Media sharing" : "Chia sẻ ảnh/video") : settings === "explorer" ? "Mekong Passport" : settings === "passport" ? t.passport : settings === "history" ? (en?"Points history":"Lịch sử Điểm") : settings === "rewards" ? (en?"Rewards":"Phần thưởng") : settings === "stamps" ? t.stamps : settings === "favorites" ? t.favorites : settings === "saved" ? (en?"Saved":"Đã lưu") : settings === "people" ? (en?"Followers":"Người theo dõi") : (en ? "Settings" : "Cài đặt")}</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
          {settings === "menu" && <ul className="settings-menu">
            <li><Button variant="ghost" className="w-full justify-between" onClick={() => setSettings("edit")}><UserRound size={18} className="text-primary"/><span><strong>{t.edit}</strong><small className="truncate">@{profile.handle} · {profile.is_private ? (en ? "Private" : "Riêng tư") : (en ? "Public" : "Công khai")}</small></span><ChevronRight size={16}/></Button></li>
            <li><Button variant="ghost" className="w-full justify-between" onClick={() => setSettings("sharing")}><ImagePlus size={18} className="text-primary"/><span><strong>{en ? "Photo sharing" : "Chia sẻ ảnh"}</strong><small>{en ? "Beauty, Flow and cover permissions" : "Quyền Beauty, Flow và ảnh bìa"}</small></span><ChevronRight size={16}/></Button></li>
            <li><Link to="/integration"><ShieldCheck size={18} className="text-primary"/><span><strong>{en ? "Pi & account security" : "Pi & bảo mật tài khoản"}</strong><small>{en ? "Pi identity, devices, sessions" : "Danh tính Pi, thiết bị, phiên"}</small></span><ChevronRight size={16}/></Link></li>
            <li><Link to="/policies"><FileText size={18} className="text-primary"/><span><strong>{en ? "Policies & transparency" : "Chính sách & minh bạch"}</strong><small>{en ? "Community, privacy and business rules" : "Cộng đồng, quyền riêng tư, doanh nghiệp"}</small></span><ChevronRight size={16}/></Link></li>

            <li><Button variant="ghost" className="w-full justify-between" onClick={() => setSettings("passport")}><BookOpen/><span>{en ? "Passport & stamps" : "Hộ chiếu & dấu"}</span><ChevronRight/></Button></li>
            {showRewards && <><li><Button variant="ghost" className="w-full justify-between" onClick={() => setSettings("history")}><BookOpen/><span>{en ? "Points history" : "Lịch sử Điểm"}</span><ChevronRight/></Button></li>
            <li><Button variant="ghost" className="w-full justify-between" onClick={() => setSettings("rewards")}><BookOpen/><span>{en ? "Rewards" : "Phần thưởng"}</span><ChevronRight/></Button></li></>}
            <li><Link to="/journey"><BookOpen/><span>{en ? "My Trip" : "Chuyến đi của tôi"}</span><ChevronRight/></Link></li>
            <li><Link to="/connect"><UserRound/><span>{en ? "My Business" : "Doanh nghiệp của tôi"}</span><ChevronRight/></Link></li>
            <li><Button variant="ghost" className="w-full justify-between" onClick={() => setSettings("favorites")}><BookOpen/><span>{t.favorites}</span><ChevronRight/></Button></li>
            <li><Button variant="ghost" className="w-full justify-between" onClick={() => setSettings("saved")}><BookOpen/><span>{en ? "Saved" : "Đã lưu"}</span><ChevronRight/></Button></li>
            {isAdmin && <li><Link to="/admin"><ShieldCheck/><span>{t.admin}</span><ChevronRight/></Link></li>}
          </ul>}
          {settings === "menu" && <><ProfileSettingsList/><Button variant="ghost" className="mt-6 w-full text-destructive" onClick={signOut}><LogOut />{t.signout}</Button></>}
          {settings === "drafts" && (drafts.length ? drafts.map((p) => <MomentCard key={p.id} moment={p} />) : <p className="muted-note py-8">{en ? "No drafts." : "Không có bản nháp."}</p>)}
          {settings === "sharing" && <ReuseSettings/>}
          {settings === "passport" && <>      <section className="passport-summary">
        <div>
          <div className="flex items-center gap-3">
            <BookOpen className="text-primary" />
            <h2>{t.passport}</h2>
          </div>
          <p className="muted-note mt-2">{t.nonMonetary}</p>
        </div>
        <div className="passport-stat">
          <strong>{lifetime.toLocaleString()}</strong>
          <span>{en ? "Lifetime Points" : "Điểm trọn đời"}</span>
        </div>
        <div className="passport-stat">
          <strong>{(passport.data?.redeemable ?? 0).toLocaleString()}</strong>
          <span>{en ? "Redeemable Points" : "Điểm có thể dùng"}</span>
        </div>
        <div className="passport-stat">
          <strong>{stampPlaces.length}</strong>
          <span>{t.stamps}</span>
        </div>
        {progress && (
          <div className="passport-progress">
            <div className="passport-progress-bar" role="progressbar" aria-label={en ? "Rank progress" : "Tiến độ hạng"} aria-valuenow={Math.round(progress.percent)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress.percent}%` }} /></div>
            <small>{progress.next ? (en ? `${progress.remaining} lifetime Points to ${progress.next.en}` : `Còn ${progress.remaining} điểm trọn đời để đạt ${progress.next.vi}`) : (en ? "Highest rank reached" : "Đã đạt hạng cao nhất")}</small>
          </div>
        )}
      </section>
<Button variant="outline" onClick={() => setSettings("stamps")}>{t.stamps}</Button></>}
        {settings === "explorer" ? <ExplorerPassport en={en} /> : settings === "rewards" ? <MemberRewards en={en} redeemable={passport.data?.redeemable ?? 0} /> : settings === "stamps" ? (
          stampPlaces.length ? (
            <div className="stamp-grid">
              {stampPlaces.map((p) => {
                const place = discovery.places.find((x) => x.id === p.place_id);
                return (
                  <div key={p.place_id} className="passport-stamp">
                    <strong>{place ? (en ? place.name : place.name_vi) : p.business_name || (en ? "Verified visit" : "Chuyến thăm đã xác minh")}</strong>
                    <small>{p.visit_date ?? new Date(p.created_at).toLocaleDateString()}</small>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="muted-note py-8">{en ? "Stamps appear only after a moderator verifies a firsthand visit with original media." : "Dấu chỉ xuất hiện khi chuyến thăm trực tiếp có ảnh gốc được người kiểm duyệt xác minh."}</p>
          )
        ) : settings === "history" ? (
          passport.isPending ? <p aria-busy="true">{t.loading}</p> : passport.isError ? <p role="alert">{passport.error.message}</p> : <><RewardHistory rows={passport.data?.history ?? []} en={en} /><AdminPagination page={historyPage} total={passport.data?.historyTotal ?? 0} onPage={setHistoryPage} pending={passport.isFetching} /></>
        ) : settings === "saved" ? (
          ex?.savedPosts.length ? (
            ex.savedPosts.map((p) => <MomentCard key={p.id} moment={p} />)
          ) : (
            <p className="muted-note py-8">{en ? "Bookmark community posts to find them here." : "Lưu bài viết cộng đồng để xem lại tại đây."}</p>
          )
        ) : settings === "people" ? (
          <div className="people-grid">
            {(["followers", "following"] as const).map((k) => (
              <div key={k} className="form-panel">
                <h3>{k === "followers" ? (en ? "Followers" : "Người theo dõi") : (en ? "Following" : "Đang theo dõi")}</h3>
                {(ex?.[k] ?? []).length ? (
                  ex?.[k].map((p) => (
                    <div key={p.id} className="person-row">
                      <Avatar name={p.username} />
                      <span className="min-w-0"><strong>{p.username}</strong> <em className="handle">@{p.handle}</em></span>
                    </div>
                  ))
                ) : (
                  <p className="muted-note">{en ? "No one yet." : "Chưa có ai."}</p>
                )}
              </div>
            ))}
          </div>
        ) : settings === "favorites" ? (
          favoritePlaces.length ? (
            <div className="place-grid">{favoritePlaces.map(p => <PlaceCard key={p.id} place={p}/>)}</div>
          ) : <p className="muted-note py-8">{en ? "No favorite places yet." : "Chưa có địa điểm yêu thích."}</p>
        ) : null}
          {settings === "edit" && (
        <form
          className="grid gap-4"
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
              <Input
                id="country"
                name="country"
                defaultValue={profile.country}
                maxLength={100}
                required
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="profile-handle">{en ? "Unique @username" : "@tên người dùng"}</label>
              <Input id="profile-handle" name="handle" defaultValue={profile.handle} minLength={3} maxLength={30} pattern="[a-zA-Z0-9_.]{3,30}" required />
            </div>
            <label className="privacy-toggle">
              <input type="checkbox" name="is_private" defaultChecked={profile.is_private} />
              <span>{en ? "Private profile — hide my followers and following lists" : "Hồ sơ riêng tư — ẩn danh sách theo dõi"}</span>
            </label>
          </div>
          <div className="field">
            <label htmlFor="bio">{t.bio}</label>
            <Textarea id="bio" name="bio" defaultValue={profile.bio} maxLength={500} />
          </div>
          <div className="grid gap-4">
            <LanguagePicker value={preferredLanguage} onChange={setPreferredLanguage} label={t.language}/>
            <Button disabled={mutation.isPending}>{t.saveProfile}</Button>
          </div>
        </form>
          )}
          </div>
        </SheetContent>
      </Sheet>
      <section className="pf-content">
        <div className="pf-tabs" role="tablist" aria-label={en ? "Your content" : "Nội dung của bạn"}>
          {([["posts", en ? "Moments" : "Khoảnh khắc"], ["feedback", en ? "Reviews" : "Đánh giá"], ["saved", en ? "Saved" : "Đã lưu"]] as const).map(([id, label]) => <button type="button" role="tab" aria-selected={tab === id} key={id} onClick={() => setTab(id)}>{label}</button>)}
        </div>
        {tab === "posts" && <div role="tabpanel">
          {drafts.length > 0 && <button type="button" className="pf-drafts-pill" onClick={() => setSettings("drafts")}><FileText size={14} />{en ? `Drafts (${drafts.length})` : `Bản nháp (${drafts.length})`}</button>}
          {momentsShown.length ? <div className="pf-grid">{momentsShown.map((p) => <MomentCard key={p.id} moment={p} photoTile onOpen={() => setViewing(p.id)} />)}</div>
            : <PfEmpty icon={<ImagePlus />} text={en ? "No moments yet" : "Chưa có khoảnh khắc nào"} action={<Button asChild><Link to="/create">{en ? "Post your first moment" : "Đăng khoảnh khắc đầu tiên"}</Link></Button>} />}
          <MyCommentReviews />
        </div>}
        {tab === "feedback" && <div role="tabpanel" className="pf-list">{reviews.length ? reviews.map((p) => <MomentCard key={p.id} moment={p} />) : <PfEmpty icon={<Star />} text={en ? "No reviews yet" : "Chưa có đánh giá nào"} action={<Button asChild variant="outline"><Link to="/" search={{ mode: "nearby" }}>{en ? "Find a place nearby" : "Tìm địa điểm gần bạn"}</Link></Button>} />}</div>}
        {tab === "saved" && <div role="tabpanel">{favoritePlaces.length ? <div className="pf-saved">{favoritePlaces.map(p => <PlaceCard key={p.id} place={p}/>)}</div> : <PfEmpty icon={<Heart />} text={en ? "No saved places yet" : "Chưa lưu địa điểm nào"} action={<Button asChild variant="outline"><Link to="/" search={{ mode: "nearby" }}>{en ? "Explore nearby" : "Khám phá gần bạn"}</Link></Button>} />}</div>}
      </section>
      <Sheet open={viewing !== null} onOpenChange={(o) => !o && setViewing(null)}>
        <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto">
          <SheetHeader><SheetTitle>{en ? "Moment" : "Khoảnh khắc"}</SheetTitle></SheetHeader>
          {posts.filter(p => p.id === viewing).map(p => <MomentCard key={p.id} moment={p} />)}
        </SheetContent>
      </Sheet>
    </div>
  );
}
function PfEmpty({ icon, text, action }: { icon: React.ReactNode; text: string; action: React.ReactNode }) {
  return <div className="pf-empty"><span aria-hidden="true">{icon}</span><p>{text}</p>{action}</div>;
}
