import { POST_PRIVACY_COPY } from "./post-privacy-sheet";
import { MomentTile } from "./moment-tile";
import { sc } from "@/lib/mekong/share-copy";
import { LinkCard, ResharedCard, PollBlock } from "./share-parts";
import { togglePin } from "@/lib/mekong/share.functions";
import { canPinMore } from "@/lib/mekong/share";
import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useIdentity, IdentityCorner, MemberIdentity, UserIdentityCorner } from "./identity-badge";
import { capabilityAllows } from "@/lib/mekong/content-privacy";
import { setMemberBlocked } from "@/lib/mekong/content-privacy.functions";
import { siteOrigin } from "@/lib/mekong/site-url";
import { CountryFlag } from "@/components/mekong/country-flag";
import { trustedMetrics } from "@/lib/mekong/fraud";
import { MediaControls } from "./media-controls";
import { Link } from "@tanstack/react-router";
import { readAttachments, readItems, currencyTotals } from "@/lib/mekong/feedback-validation";
import { originalPrice } from "@/lib/mekong/place-validation";
import { Money } from "./money";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MoreHorizontal, Link as LinkIcon, MessageCircle, Share2, Flag, MapPin, Star, Send, Trash2, Bookmark, UserPlus, UserCheck, Pin, Repeat2, Globe2, Users, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MomentMedia } from "./media";
import {
  toggleLike,
  addComment,
  reportMoment,
  deleteMoment,
  toggleFollow,
  toggleSavedPost,
  setReaction,
} from "@/lib/mekong/data.functions";
import { discoveryQuery, type Moment } from "@/lib/mekong/queries";
import { Avatar } from "./avatar";
import { AuthorLink } from "./author-link";
import { ReactionButton, ReactionCount, MediaFrame, CheckinChip } from "./post-parts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { canManagePost, authorStatusPill, relativeTime } from "@/lib/mekong/post-menu";
import { reactionOf, type ReactionId } from "@/lib/mekong/reactions";
import { useProfileExtras } from "./use-profile-extras";
import { ModerationNotice } from "./moderation-notice";
import { useMekong } from "./context";
import { useRecordShare } from "./use-record-share";
import { readProvenance } from "@/lib/mekong/gallery-validation";
import { countryName } from "@/lib/mekong/countries";
import { LocationLink } from "./location-link";
import { PostTrust } from "./trust-indicators";
import { usePassportIdentities } from "./use-passport";
import { ShareEvidence } from "./share-evidence";
import { TranslatedContent } from "./translated-content";
import { BeautyFlowSettings } from "./beauty-flow-settings";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { beautyPhotoIdentity } from "@/lib/mekong/moment-distribution";
export function MomentCard({ moment, photoTile = false, onOpen, avatars, focusComment, profileTile=false, pinned=false, pinCount=0, detail=false }: { moment: Moment; photoTile?: boolean; onOpen?: () => void; avatars?: Record<string, string>; focusComment?: string | undefined; profileTile?:boolean; pinned?: boolean; pinCount?: number; detail?: boolean }) {
 const uiCopy = useUiCopy();

  const { t, user, language } = useMekong();
  const attachments = readAttachments(moment.attachments);
  const items = readItems(moment.review_items);
  const provenance = readProvenance(moment.photo_provenance);
  const beautyPhoto = beautyPhotoIdentity(moment);
  const [commentsOpen, setCommentsOpen] = useState(detail);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [shareEvidenceOpen, setShareEvidenceOpen] = useState(false);
  useEffect(()=>{
    if(!focusComment)return;
    if(!commentsOpen){setCommentsOpen(true);return;}
    const frame=requestAnimationFrame(()=>document.getElementById(`comment-${focusComment}`)?.scrollIntoView({block:"center",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
    return()=>cancelAnimationFrame(frame);
  },[focusComment,commentsOpen,moment.id,moment.comments.length]);

  const [comment, setComment] = useState("");
  const [parentId, setParentId] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reportedComment, setReportedComment] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const client = useQueryClient();
  const likeFn = useServerFn(toggleLike);
  const commentFn = useServerFn(addComment);
  const reportFn = useServerFn(reportMoment);
  const deleteFn = useServerFn(deleteMoment);
  const remove = useMutation({
    mutationFn: () => deleteFn({ data: moment.id }),
    onSuccess: () => {
      refresh();
      toast.success(language === "en" ? uiCopy.u_6a9ab7b588 : uiCopy.u_6a9ab7b588);
    },
    onError: (e) => toast.error(e.message),
  });
  const { data: discovery } = useQuery(discoveryQuery);
  const extras = useProfileExtras();
  const identities = usePassportIdentities([moment.user_id, ...moment.comments.map((c) => c.user_id)]);
  const frameOf = (id: string) => identities.data?.[id]?.frame;
  const followFn = useServerFn(toggleFollow);
  const saveFn = useServerFn(toggleSavedPost);
  const avatarOf = (userId: string, path?: string | null) =>
    userId === user?.id
      ? extras.data?.avatarUrl
      : path
        ? avatars?.[path] ?? discovery?.avatars[path]
        : null;
  const following = !!extras.data?.following.some((f) => f.id === moment.user_id);
  const canComment=capabilityAllows(moment.comments_policy,following), canShare=moment.audience === "public" && moment.media_visibility === "public" && capabilityAllows(moment.sharing_policy,following);
  const blockFn=useServerFn(setMemberBlocked);
  const block=useMutation({mutationFn:()=>blockFn({data:{id:moment.user_id,blocked:true}}),onSuccess:refresh,onError:e=>toast.error(e.message)});
  const saved = !!extras.data?.savedIds.includes(moment.id);
  const follow = useMutation({
    mutationFn: () => followFn({ data: { user_id: moment.user_id, following } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const save = useMutation({
    mutationFn: () => saveFn({ data: { post_id: moment.id, saved } }),
    onSuccess: () => {
      refresh();
      toast.success(
        saved
          ? language === "en" ? uiCopy.u_9f5e4ae248 : uiCopy.u_9f5e4ae248
          : language === "en" ? uiCopy.u_ce02fcc97b : uiCopy.u_ce02fcc97b,
      );
    },
    onError: (e) => toast.error(e.message),
  });
  const liked = moment.likes.some((l) => l.user_id === user?.id);
  const myRow = moment.likes.find((l) => l.user_id === user?.id);
  const myReaction = myRow ? reactionOf(myRow.reaction) : null;
  const [captionOpen, setCaptionOpen] = useState(false);
  const publishedComments = moment.comments.filter((c) => c.status === "published");
  const authorPill = authorStatusPill(moment);
  const reactFn = useServerFn(setReaction);
  const react = useMutation({ mutationFn: (r: ReactionId) => reactFn({ data: { post_id: moment.id, current: myReaction, reaction: r } }), onSuccess: () => refresh(), onError: (e) => toast.error(e.message) });
  function quickLove() { if (!myReaction && !react.isPending) react.mutate("love"); }
  function refresh() {
    refreshMomentQueries(client);
  }
  const like = useMutation({
    mutationFn: () => likeFn({ data: { post_id: moment.id, liked } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const submitComment = useMutation({
    mutationFn: () =>
      commentFn({ data: { post_id: moment.id, body: comment, parent_id: parentId } }),
    onSuccess: (result) => {
      if (result.status !== "hidden") { setComment(""); setParentId(null); }
      if (result.status !== "published") toast(result.reason);
      refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const report = useMutation({
    mutationFn: () => reportFn({ data: { post_id: moment.id, reason, ...(reportedComment ? { comment_id: reportedComment } : {}) } }),
    onSuccess: () => {
      toast.success(language === "en" ? uiCopy.u_5adf0ddb90 : uiCopy.u_5adf0ddb90);
      setReporting(false);
      setReportedComment(null);
      setReason("");
    },
    onError: (e) => toast.error(e.message),
  });

  function requireUser(action: () => void) {
    if (!user) {
      toast(t.authNeeded);
      return;
    }
    action();
  }
  const recordShare = useRecordShare();
  function postUrl() { return moment.forum_country ? `${siteOrigin()}/world/${moment.forum_country}?post=${moment.id}` : moment.is_gallery ? `${siteOrigin()}/gallery?photo=${moment.id}` : moment.is_flow ? `${siteOrigin()}/flow?post=${moment.id}` : `${siteOrigin()}/community?moment=${moment.id}`; }
  async function share() {
    if(!canShare)return;
    const url = postUrl();
    try {
      if (navigator.share)
        await navigator.share({ title: uiCopy.u_ad6016449d, text: moment.body.slice(0, 120), url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success(language === "en" ? uiCopy.u_4ddf6f1d3e : uiCopy.u_4ddf6f1d3e);
      }
      recordShare({ post_id: moment.id });
      if (user && user.id !== moment.user_id)
        toast(language === "en" ? uiCopy.u_b0ba1cb2f4 : uiCopy.u_b0ba1cb2f4, {
          action: { label: language === "en" ? uiCopy.u_cc88345709 : uiCopy.u_cc88345709, onClick: () => setShareEvidenceOpen(true) },
        });
    } catch {}
  }
  const pinFn = useServerFn(togglePin);
  const pin = useMutation({ mutationFn: () => pinFn({ data: { post_id: moment.id, pinned } }), onSuccess: refresh, onError: (e) => toast.error(e.message) });
  const hasMedia = attachments.length > 0 || !!moment.media_path;
  const longCaption = moment.body.length > 240 || moment.body.split("\n").length > 4;
  const authorIdentity = useIdentity(moment.user_id);
  const PrivacyIcon = moment.audience === "followers" ? Users : moment.audience === "only_me" ? Lock : Globe2;
  if(profileTile)return <MomentTile moment={moment} {...(onOpen?{onOpen}:{})}/>;
  return (
    <article className={`moment-card ${moment.is_gallery ? "gallery-photo" : ""} ${photoTile ? "gallery-tile" : ""}${detail ? " post-detail-card" : ""}`}>
      {shareEvidenceOpen && <ShareEvidence postId={moment.id} en={language === "en"} onClose={() => setShareEvidenceOpen(false)} />}
      <header className="moment-header">
        <AuthorLink handle={moment.profiles?.handle} className="moment-author">
          <Avatar
            name={moment.profiles?.username}
            url={avatarOf(moment.user_id, moment.profiles?.avatar_path)}
            frame={frameOf(moment.user_id)}
            badge={<IdentityCorner identity={authorIdentity}/>}
          />
          <div className="min-w-0">
            <strong><MemberIdentity name={moment.profiles?.username ?? uiCopy.u_c16ea6613a} identity={authorIdentity}/></strong>
            <span className="moment-author-meta">{pinned && <Pin size={11}/>}<time dateTime={moment.created_at}>{relativeTime(moment.created_at, language)}</time><span aria-hidden="true">·</span><PrivacyIcon size={14} aria-label={moment.audience}/></span>
          </div>
        </AuthorLink>
        <div className="moment-header-controls">
          {!photoTile && canManagePost(user?.id, moment.user_id) && authorPill && <span className="status-pill">{authorPill === "draft" ? (language === "en" ? uiCopy.u_6971cc7442 : uiCopy.u_6971cc7442) : authorPill === "pending" ? t.pending : (language === "en" ? uiCopy.u_c5051bf796 : uiCopy.u_c5051bf796)}</span>}
          {!photoTile && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={language === "en" ? uiCopy.u_16d491dc20 : uiCopy.u_16d491dc20}><MoreHorizontal /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem disabled={save.isPending} onSelect={() => requireUser(() => save.mutate())}><Bookmark size={16}/>{saved ? language === "vi" ? "Bỏ lưu bài viết" : "Unsave post" : language === "vi" ? "Lưu bài viết" : "Save post"}</DropdownMenuItem>
              {user?.id === moment.user_id && <DropdownMenuItem onSelect={() => setPrivacyOpen(true)}>{moment.audience === "public" ? <Globe2 size={14}/> : <Lock size={14}/>} {POST_PRIVACY_COPY[language].privacy}</DropdownMenuItem>}
              {user?.id !== moment.user_id && <MediaControls moment={moment} menu/>}
              {canManagePost(user?.id, moment.user_id) ? <>
                <DropdownMenuItem asChild>{moment.is_share ? <Link to="/create" search={{kind:"share",edit:moment.id}}>{language === "en" ? uiCopy.u_0963749f2c : uiCopy.u_0963749f2c}</Link> : moment.is_simple_moment ? <Link to="/create" search={{edit:moment.id}}>{language === "en" ? uiCopy.u_0963749f2c : uiCopy.u_0963749f2c}</Link> : moment.is_flow ? <Link to="/flow/upload" search={{edit:moment.id}}>{language === "en" ? uiCopy.u_0963749f2c : uiCopy.u_0963749f2c}</Link> : moment.forum_country ? <Link to="/world/compose" search={{edit:moment.id}}>{language === "en" ? uiCopy.u_0963749f2c : uiCopy.u_0963749f2c}</Link> : moment.is_gallery ? <Link to="/gallery/upload" search={{edit:moment.id}}>{language === "en" ? uiCopy.u_0963749f2c : uiCopy.u_0963749f2c}</Link> : <Link to="/create" search={{edit:moment.id}}>{language === "en" ? uiCopy.u_0963749f2c : uiCopy.u_0963749f2c}</Link>}</DropdownMenuItem>
                {moment.is_share && moment.status === "published" && <DropdownMenuItem disabled={pin.isPending || (!pinned && !canPinMore(pinCount))} onSelect={() => pin.mutate()}><Pin />{pinned ? (sc(language === "en", "s_bb792693")) : (sc(language === "en", "s_87deb227"))}</DropdownMenuItem>}
                <DropdownMenuItem className="text-destructive" disabled={remove.isPending} onSelect={() => { if (window.confirm(language === "en" ? uiCopy.u_8c284770e8 : uiCopy.u_8c284770e8)) remove.mutate(); }}><Trash2 />{language === "en" ? uiCopy.u_aa1d94fc16 : uiCopy.u_aa1d94fc16}</DropdownMenuItem>
              </> : <>
                <DropdownMenuItem disabled={follow.isPending} onSelect={() => requireUser(() => follow.mutate())}>{following ? <UserCheck/> : <UserPlus/>}{following ? language === "en" ? uiCopy.u_dc2aa53fbc : uiCopy.u_dc2aa53fbc : language === "en" ? uiCopy.u_a54c812fce : uiCopy.u_a54c812fce}</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => requireUser(() => { setReportedComment(null); setReporting(true); })}><Flag />{t.report}</DropdownMenuItem>
                <DropdownMenuItem disabled={block.isPending} onSelect={()=>requireUser(()=>block.mutate())}>{language==="en"?uiCopy.u_849e51fad0:uiCopy.u_849e51fad0}</DropdownMenuItem>
                {canShare && moment.status === "published" && <DropdownMenuItem asChild><Link to="/create" search={{ reshare: moment.reshare_of ?? moment.id }}><Repeat2 />{sc(language === "en", "s_833d39d3")}</Link></DropdownMenuItem>}
                {canShare && <DropdownMenuItem onSelect={() => { void navigator.clipboard?.writeText(postUrl()).then(() => { recordShare({ post_id: moment.id }); }).then(() => toast.success(language === "en" ? uiCopy.u_4ddf6f1d3e : uiCopy.u_4ddf6f1d3e)); }}><LinkIcon />{language === "en" ? uiCopy.u_8607e0cea5 : uiCopy.u_8607e0cea5}</DropdownMenuItem>}
              </>}
            </DropdownMenuContent></DropdownMenu>}
        </div>
      </header>
      {user?.id === moment.user_id && <MediaControls key={`${moment.id}:${privacyOpen}`} moment={moment} open={privacyOpen} onOpenChange={setPrivacyOpen}/>}
      <div className="moment-content">
        {moment.forum_country && <Link className="forum-post-country" to="/world/$country" params={{ country: moment.forum_country }}><CountryFlag code={moment.forum_country} language={language}/> {countryName(moment.forum_country, language)}</Link>}
        {moment.business_name && <h3>{moment.business_name}</h3>}
        {moment.feeling && <p className="share-feeling">{sc(language === "en", "s_ed8c35a1")} {moment.feeling}</p>}{moment.body.trim() && <div className={`moment-caption ${captionOpen ? "" : "line-clamp-4"}`}>{moment.status === "published" ? <TranslatedContent kind="post" id={moment.id} original={moment.body} source={moment.language}/> : <p>{moment.body}</p>}</div>}{!photoTile && moment.body.trim() && longCaption && <button type="button" className="moment-more" onClick={() => setCaptionOpen(o => !o)}>{captionOpen ? (language === "en" ? uiCopy.u_b075cef228 : uiCopy.u_b075cef228) : (language === "en" ? uiCopy.u_a0a9a390c7 : uiCopy.u_a0a9a390c7)}</button>}
        {!moment.is_gallery && attachments.map(a => a.caption && a.caption !== moment.body ? <p key={a.path} className="moment-caption">{a.caption}</p> : null)}
        {moment.link_url && <LinkCard url={moment.link_url}/>}
        {moment.reshare_of && <ResharedCard id={moment.reshare_of}/>}
        {moment.poll && moment.status === "published" && <PollBlock postId={moment.id} poll={moment.poll}/>}
        {canManagePost(user?.id, moment.user_id) && <PostTrust post={moment}/>}
        
        {provenance && <div className="gallery-credit">{photoTile && <LocationLink country={moment.gallery_country ?? moment.forum_country} province={provenance.province} locality={provenance.locality}/>}{provenance.source === "external" && <span>© {provenance.credit} · <a href={provenance.source_url} target="_blank" rel="noopener noreferrer">{language === "en" ? uiCopy.u_2fbceed933 : uiCopy.u_2fbceed933} ↗</a> · {provenance.license}</span>}</div>}
        {items.length>0&&<div className="feedback-item-list">{items.map((item,n)=><div key={n}><span>{item.name}</span><Money amount={item.amount} currency={item.currency}/></div>)}{Object.entries(currencyTotals(items)).map(([currency,amount])=><div className="feedback-total" key={currency}><strong>{language==="en"?uiCopy.u_de995d8367:uiCopy.u_de995d8367}: </strong><Money amount={amount} currency={currency}/></div>)}</div>}
        {items.length===0&&moment.price_vnd!==null&&<div className="feedback-total"><Money amount={moment.price_vnd} currency="VND"/></div>}
        <div className="moment-details">
          {moment.metric_eligible && moment.rating && (
            <span>
              <Star size={13} className="text-gold" />
              {moment.rating}/5
            </span>
          )}
          {moment.food_name && <span>{moment.food_name}</span>}
          {moment.price_vnd !== null && <span>{moment.price_vnd.toLocaleString(uiCopy.locale)} ₫</span>}
          {moment.address && (
            <span>
              <MapPin size={12} />
              {moment.address}
            </span>
          )}
          {moment.visit_date && <span>{moment.visit_date}</span>}
          {(moment.google_maps_url || (moment.latitude!==null && moment.longitude!==null)) && <a target="_blank" rel="noopener noreferrer" href={moment.google_maps_url || `https://www.google.com/maps/dir/?api=1&destination=${moment.latitude},${moment.longitude}`}>{uiCopy.u_bd81d8985b}</a>}
          {moment.place_id&&<Link to="/places/$id" params={{id:moment.place_id}}>{language==="en"?uiCopy.u_4fb596ada5:uiCopy.u_4fb596ada5}</Link>}
          {moment.suggested_place&&<span>{language==="en"?uiCopy.u_dc65662583:uiCopy.u_dc65662583}: {moment.suggested_place}</span>}
        </div>
      </div>
      {!photoTile&&<CheckinChip moment={moment} locality={provenance?.locality} province={provenance?.province}/>}
      {photoTile && <Button variant="ghost" className="gallery-open" aria-label={language === "en" ? uiCopy.u_d71249a4e4 : uiCopy.u_d71249a4e4} onClick={onOpen}><MediaFrame count={1}><MomentMedia postId={moment.id} path={moment.media_path} type="image" alt={moment.body || provenance?.locality || provenance?.province || uiCopy.u_19582c0d98}/></MediaFrame></Button>}

      {!photoTile && hasMedia && <MediaFrame count={attachments.length || 1} onDoubleTap={() => requireUser(() => quickLove())}>{attachments.length ? attachments.map((a,index)=><figure key={a.path}><MomentMedia postId={moment.id} path={a.path} type={a.type} alt={a.caption||provenance?.province||moment.business_name} index={index}/></figure>) : <MomentMedia postId={moment.id} path={moment.media_path} type={moment.media_type} alt={moment.business_name||"Mekong moment"}/>}</MediaFrame>}
      {user?.id === moment.user_id && !moment.is_draft && moment.status !== "published" && <ModerationNotice kind="post" id={moment.id} status={moment.status} reason={moment.moderation_reason} />}
      {moment.status === "published" && (
        <>
          <div className="moment-actions">
            <div className="moment-like-group"><ReactionButton current={myReaction} pending={react.isPending} onReact={r => requireUser(() => react.mutate(r))} /><ReactionCount likes={moment.likes}/></div>
            <Button variant="ghost" aria-label={language === "en" ? uiCopy.u_f1737f2dc2 : uiCopy.u_f1737f2dc2} onClick={() => setCommentsOpen(!commentsOpen)}>
              <MessageCircle />
              {trustedMetrics(moment.comments).filter((c) => c.status === "published").length}
            </Button>
            <Button variant="ghost" size="icon" aria-label={t.shareAction} disabled={!canShare} onClick={share}><Share2/></Button>
            {moment.status === "published" && (
              <Button
                variant="ghost"
                size="icon"
                className={`moment-bookmark${saved ? " is-saved" : ""}`}
                aria-label={language === "en" ? uiCopy.u_677e408912 : uiCopy.u_677e408912}
                title={language === "en" ? uiCopy.u_677e408912 : uiCopy.u_677e408912}
                disabled={save.isPending}
                onClick={() => requireUser(() => save.mutate())}
              >
                <Bookmark fill={saved ? "currentColor" : "none"} />
              </Button>
            )}
          </div>
          {!photoTile && !commentsOpen && publishedComments.length > 0 && <div className="comment-preview">{publishedComments.slice(0, 2).map(c => <p key={c.id}><AuthorLink handle={c.profiles?.handle} className="font-semibold"><MemberIdentity name={c.profiles?.username} userId={c.user_id}/></AuthorLink> {c.body}</p>)}{publishedComments.length > 2 && <button type="button" className="moment-more" onClick={() => setCommentsOpen(true)}>{language === "en" ? formatUi(uiCopy.u_fa9f7287b1, [publishedComments.length]) : formatUi(uiCopy.u_fa9f7287b1, [publishedComments.length])}</button>}</div>}
          {(commentsOpen || detail) && (
            <>
              <div className="comment-list">
                {moment.comments.filter((c) => c.status === "published").map((c) => (
                  <div id={`comment-${c.id}`} key={c.id} className={`comment-item ${c.parent_id ? "ml-5" : ""} ${focusComment===c.id?"is-focused":""}`}>
                    <strong className="comment-author">
                      <AuthorLink handle={c.profiles?.handle} className="inline-flex items-center gap-2"><Avatar name={c.profiles?.username} url={avatarOf(c.user_id, c.profiles?.avatar_path)} frame={frameOf(c.user_id)} badge={<UserIdentityCorner userId={c.user_id}/>} />
                      <MemberIdentity name={c.profiles?.username} userId={c.user_id}/></AuthorLink>
                      {c.parent_id && ` · ${t.reply}`}
                    </strong>
                    <TranslatedContent kind="comment" id={c.id} original={c.body}/>
                    <Button
                      variant="link"
                      size="sm"
                      disabled={!canComment}
                      onClick={() => requireUser(() => setParentId(c.id))}
                    >
                      {t.reply}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => requireUser(() => { setReportedComment(c.id); setReporting(true); })}><Flag size={14} />{t.report}</Button>
                  </div>
                ))}
              </div>
              {canComment && <form
                className="comment-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  requireUser(() => submitComment.mutate());
                }}
              >
                <Input
                  aria-label={t.comment}
                  maxLength={1000}
                  placeholder={parentId ? `${t.reply}…` : language === "vi" ? "Thêm bình luận…" : "Add a comment…"}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
                <Button size="icon" aria-label={t.comment} disabled={submitComment.isPending}>
                  <Send className={submitComment.isPending ? "animate-pulse" : ""} />
                </Button>
              </form>}
            </>
          )}
          {reporting && (
            <form
              className="comment-form"
              onSubmit={(e) => {
                e.preventDefault();
                report.mutate();
              }}
            >
              <Input
                aria-label={t.report}
                placeholder={language === "en" ? uiCopy.u_cd8c0438cc : uiCopy.u_cd8c0438cc}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                minLength={3}
                maxLength={500}
                required
              />
              <Button type="submit" disabled={report.isPending}>
                {t.report}
              </Button>
            </form>
          )}
        </>
      )}
    </article>
  );
}
