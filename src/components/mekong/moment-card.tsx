import { flushSync } from "react-dom";
import { InlinePostEditor } from "./inline-post-editor";
import { PostPhotoDownload } from "./post-photo-download";
import { MemberPhotoLightbox } from "./member-photo-lightbox";
import { PostLocationChip } from "./post-location-chip";
import { EmojiText } from "./emoji-text";
import { POST_PRIVACY_COPY } from "./post-privacy-sheet";
import { MomentTile } from "./moment-tile";
import { sc } from "@/lib/mekong/share-copy";
import { ResharedCard, PollBlock } from "./share-parts";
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
import { useEffect, useRef, useState } from "react";
import { EmojiInsertButton } from "./emoji-picker";
import { EmojiReactions } from "./emoji-reactions";
import { reactToComment } from "@/lib/mekong/comment-reactions.functions";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MoreHorizontal, Pencil, Ban, Link as LinkIcon, MessageCircle, Share2, Flag, MapPin, Star, Send, Trash2, Bookmark, UserPlus, UserCheck, Pin, Repeat2, Globe2, Users, Lock } from "lucide-react";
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
import { ReactionButton, ReactionCount, MediaFrame } from "./post-parts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { canManagePost, authorStatusPill, relativeTime } from "@/lib/mekong/post-menu";
import { reactionOf, type ReactionId } from "@/lib/mekong/reactions";
import { useProfileExtras } from "./use-profile-extras";
import { ModerationNotice } from "./moderation-notice";
import { useMekong } from "./context";
import { useRecordShare } from "./use-record-share";
import { readProvenance } from "@/lib/mekong/gallery-validation";
import { countryName } from "@/lib/mekong/countries";
import { PostTrust } from "./trust-indicators";
import { usePassportIdentities } from "./use-passport";
import { ShareEvidence } from "./share-evidence";
import { TranslatedContent } from "./translated-content";
import { BeautyFlowSettings } from "./beauty-flow-settings";
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { beautyPhotoIdentity } from "@/lib/mekong/moment-distribution";
import { orderComments, type CommentOrder } from "@/lib/mekong/comment-order";
import { CornerUpLeft, ChevronDown } from "lucide-react";
export function MomentCard({ moment: incomingMoment, photoTile = false, onOpen, avatars, focusComment, profileTile=false, pinned=false, pinCount=0, detail=false }: { moment: Moment; photoTile?: boolean; onOpen?: () => void; avatars?: Record<string, string>; focusComment?: string | undefined; profileTile?:boolean; pinned?: boolean; pinCount?: number; detail?: boolean }) {
 const [editedPost,setEditedPost]=useState<Moment|null>(null),[editing,setEditing]=useState(false),inlineEditor=useRef<HTMLTextAreaElement>(null);
 const moment=editedPost&&editedPost.id===incomingMoment.id&&editedPost.revision>=incomingMoment.revision?editedPost:incomingMoment;
 const uiCopy = useUiCopy();

  const { t, user, language } = useMekong();
  const attachments = readAttachments(moment.attachments);
  const items = readItems(moment.review_items);
  const provenance = readProvenance(moment.photo_provenance);
  const beautyPhoto = beautyPhotoIdentity(moment);
  const [commentsOpen, setCommentsOpen] = useState(detail);
  const [commentOrder, setCommentOrder] = useState<CommentOrder>("newest");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [photoOpen,setPhotoOpen]=useState<number|null>(null);
  const [shareEvidenceOpen, setShareEvidenceOpen] = useState(false);
  useEffect(()=>{
    if(!focusComment)return;
    if(!commentsOpen){setCommentsOpen(true);return;}
    const frame=requestAnimationFrame(()=>document.getElementById(`comment-${focusComment}`)?.scrollIntoView({block:"center",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
    return()=>cancelAnimationFrame(frame);
  },[focusComment,commentsOpen,moment.id,moment.comments.length]);

  const [comment, setComment] = useState("");
  const commentEditor = useRef<HTMLInputElement>(null);
  const [parentId, setParentId] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reportedComment, setReportedComment] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const client = useQueryClient();
  const likeFn = useServerFn(toggleLike);
  const commentFn = useServerFn(addComment);
  const commentReactionFn = useServerFn(reactToComment);
  const commentReaction = useMutation({ mutationFn: (data: { id: string; reaction: string | null }) => commentReactionFn({ data }), onSuccess: () => refresh(), onError: e => toast.error(e.message) });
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
  const myReaction = myRow ? reactionOf(myRow.reaction_emoji ?? myRow.reaction) : null;
  const [captionOpen, setCaptionOpen] = useState(false);
  const publishedComments = moment.comments.filter((c) => c.status === "published");
  const authorPill = authorStatusPill(moment);
  const reactFn = useServerFn(setReaction);
  const react = useMutation({ mutationFn: (r: ReactionId) => reactFn({ data: { post_id: moment.id, current: myReaction, reaction: r } }), onSuccess: () => refresh(), onError: (e) => toast.error(e.message) });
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
  const hasMedia = attachments.length > 0 || !!moment.media_path;
  const longCaption = moment.body.length > 240 || moment.body.split("\n").length > 4;
  const authorIdentity = useIdentity(moment.user_id);
  const PrivacyIcon = moment.audience === "followers" ? Users : moment.audience === "only_me" ? Lock : Globe2;
  const postMenu = <div className="post-header-menu"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={language === "en" ? uiCopy.u_16d491dc20 : uiCopy.u_16d491dc20}><span className="post-menu-pill"><MoreHorizontal /></span></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="post-action-menu" onCloseAutoFocus={event=>{if(inlineEditor.current){event.preventDefault();inlineEditor.current.focus({preventScroll:true});}}}>
              {user?.id === moment.user_id && <DropdownMenuItem onSelect={() => setPrivacyOpen(true)}><Globe2/> {POST_PRIVACY_COPY[language].privacy}</DropdownMenuItem>}
              {canManagePost(user?.id, moment.user_id) ? <>
                <DropdownMenuItem onSelect={()=>{flushSync(()=>setEditing(true));inlineEditor.current?.focus({preventScroll:true});}}><Pencil/>{language==="en"?"Edit":"Sửa"}</DropdownMenuItem>
                <DropdownMenuItem className="text-destructive" disabled={remove.isPending} onSelect={() => { if (window.confirm(language === "en" ? uiCopy.u_8c284770e8 : uiCopy.u_8c284770e8)) remove.mutate(); }}><Trash2 />{language === "en" ? uiCopy.u_aa1d94fc16 : uiCopy.u_aa1d94fc16}</DropdownMenuItem>
              </> : <>
                <DropdownMenuItem onSelect={() => requireUser(() => { setReportedComment(null); setReporting(true); })}><Flag />{t.report}</DropdownMenuItem>
                <DropdownMenuItem disabled={block.isPending} onSelect={()=>requireUser(()=>block.mutate())}><Ban/>{language === "en" ? "Block this member" : "Chặn người này"}</DropdownMenuItem>
              </>}
            </DropdownMenuContent></DropdownMenu></div>;
  if(editing)return <article className="moment-card"><InlinePostEditor post={moment} editor={inlineEditor} onCancel={()=>setEditing(false)} onSaved={post=>{setEditedPost(post);setEditing(false);}}/></article>;
  if(profileTile||photoTile)return <MomentTile moment={moment} {...(onOpen?{onOpen}:{})}/>;
  return (
    <article className={`moment-card ${moment.is_gallery ? "gallery-photo" : ""}${detail ? " post-detail-card" : ""}`}>
      {photoOpen!==null&&<MemberPhotoLightbox posts={[moment]} selected={moment.id} initialIndex={photoOpen} avatars={avatars??discovery?.avatars??{}} onSelect={()=>{}} onClose={()=>setPhotoOpen(null)}/>}
      {shareEvidenceOpen && <ShareEvidence postId={moment.id} en={language === "en"} onClose={() => setShareEvidenceOpen(false)} />}
      <header className="moment-header">
        <div className="moment-author">
          <AuthorLink handle={moment.profiles?.handle}>
          <Avatar
            name={moment.profiles?.username}
            url={avatarOf(moment.user_id, moment.profiles?.avatar_path)}
            frame={frameOf(moment.user_id)}
            badge={<IdentityCorner identity={authorIdentity}/>}
          />
          </AuthorLink>
          <div className="min-w-0">
            <AuthorLink handle={moment.profiles?.handle}><strong><MemberIdentity name={moment.profiles?.username ?? uiCopy.u_c16ea6613a} identity={authorIdentity}/></strong></AuthorLink>
            <span className="moment-author-meta">{pinned && <Pin size={11}/>}{moment.is_test&&<span className="test-content-tag">TEST</span>}<time dateTime={moment.created_at}>{relativeTime(moment.created_at, language)}</time><span aria-hidden="true">·</span><PrivacyIcon size={14} aria-label={moment.audience}/><PostLocationChip moment={moment} locality={provenance?.locality} province={provenance?.province}/></span>
            {moment.edited_at&&<span className="post-edited-label">{language==="en"?"Edited":"Đã chỉnh sửa"}</span>}
          </div>
        </div>
        {postMenu}
      </header>
      {user?.id === moment.user_id && <MediaControls key={`${moment.id}:${privacyOpen}`} moment={moment} open={privacyOpen} onOpenChange={setPrivacyOpen}/>}
      <div className="moment-content">
        {moment.forum_country && <Link className="forum-post-country" to="/world/$country" params={{ country: moment.forum_country }}><CountryFlag code={moment.forum_country} language={language}/> {countryName(moment.forum_country, language)}</Link>}
        {moment.business_name && <h3>{moment.business_name}</h3>}
        {moment.feeling && <p className="share-feeling">{sc(language === "en", "s_ed8c35a1")} {moment.feeling}</p>}{moment.body.trim() && <div className={`moment-caption ${captionOpen ? "" : "line-clamp-4"}`}>{moment.status === "published" ? <TranslatedContent kind="post" id={moment.id} original={moment.body} source={moment.language}/> : <p><EmojiText text={moment.body}/></p>}</div>}{moment.body.trim() && longCaption && <button type="button" className="moment-more" onClick={() => setCaptionOpen(o => !o)}>{captionOpen ? (language === "en" ? uiCopy.u_b075cef228 : uiCopy.u_b075cef228) : (language === "en" ? uiCopy.u_a0a9a390c7 : uiCopy.u_a0a9a390c7)}</button>}
        {!moment.is_gallery && attachments.map(a => a.caption && a.caption !== moment.body ? <p key={a.path} className="moment-caption">{a.caption}</p> : null)}
        {moment.reshare_of && <ResharedCard id={moment.reshare_of}/>}
        {moment.poll && moment.status === "published" && <PollBlock postId={moment.id} poll={moment.poll}/>}
        {canManagePost(user?.id, moment.user_id) && <PostTrust post={moment}/>}
        
        {provenance && <div className="gallery-credit">{provenance.source === "external" && <span>© {provenance.credit} · <a href={provenance.source_url} target="_blank" rel="noopener noreferrer">{language === "en" ? uiCopy.u_2fbceed933 : uiCopy.u_2fbceed933} ↗</a> · {provenance.license}</span>}</div>}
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
          {moment.place_id&&<Link to="/places/$id" params={{id:moment.place_id}}>{language==="en"?uiCopy.u_4fb596ada5:uiCopy.u_4fb596ada5}</Link>}
          {moment.suggested_place&&<span>{language==="en"?uiCopy.u_dc65662583:uiCopy.u_dc65662583}: {moment.suggested_place}</span>}
        </div>
      </div>


      {hasMedia && <MediaFrame mediaKey={attachments[0]?.path ?? moment.media_path ?? moment.id} attachments={moment.attachments} count={attachments.length || 1}>{attachments.length ? attachments.map((a,index)=><figure key={a.path} onClick={event=>{if(a.type==="image"&&!(event.target instanceof Element&&event.target.closest("button")))setPhotoOpen(index);}}><MomentMedia postId={moment.id} path={a.path} type={a.type} alt={a.caption||provenance?.province||moment.business_name} index={index}/>{a.type==="image"&&<PostPhotoDownload post={moment} index={index}/>}</figure>) : <figure onClick={event=>{if(moment.media_type==="image"&&!(event.target instanceof Element&&event.target.closest("button")))setPhotoOpen(0);}}><MomentMedia postId={moment.id} path={moment.media_path} type={moment.media_type} alt={moment.business_name||"Mekong moment"}/>{moment.media_type==="image"&&<PostPhotoDownload post={moment} index={0}/>}</figure>}</MediaFrame>}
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
          {!commentsOpen && publishedComments.length > 0 && <div className="comment-preview">{publishedComments.slice(0, 2).map(c => <p key={c.id}><AuthorLink handle={c.profiles?.handle} className="font-semibold"><MemberIdentity name={c.profiles?.username} userId={c.user_id} badgeOnly/></AuthorLink> <EmojiText text={c.body}/></p>)}{publishedComments.length > 2 && <Button type="button" variant="ghost" className="moment-more" onClick={() => setCommentsOpen(true)}>{language === "en" ? formatUi(uiCopy.u_fa9f7287b1, [publishedComments.length]) : formatUi(uiCopy.u_fa9f7287b1, [publishedComments.length])}</Button>}</div>}
          {(commentsOpen || detail) && (
            <section className="post-comments">
              <header className="post-comments-heading"><h3>{language === "en" ? "Comments" : "Bình luận"} ({publishedComments.length})</h3>
                <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" className="comment-sort" aria-label={language === "en" ? "Sort comments" : "Sắp xếp bình luận"}><span>{language === "en" ? "Sort:" : "Sắp xếp:"} {commentOrder === "newest" ? language === "en" ? "Newest" : "Mới nhất" : commentOrder === "oldest" ? language === "en" ? "Oldest" : "Cũ nhất" : language === "en" ? "Most liked" : "Nhiều thích nhất"}</span><ChevronDown size={14}/></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{(["newest", "oldest", "likes"] as const).map(value=><DropdownMenuItem key={value} onSelect={()=>setCommentOrder(value)}>{value === "newest" ? language === "en" ? "Newest" : "Mới nhất" : value === "oldest" ? language === "en" ? "Oldest" : "Cũ nhất" : language === "en" ? "Most liked" : "Nhiều thích nhất"}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
              </header>
              <div className="comment-list">
                {orderComments(publishedComments, commentOrder).map((c) => (
                  <div id={`comment-${c.id}`} key={c.id} className={`comment-item ${c.parent_id ? "is-reply" : ""} ${focusComment===c.id?"is-focused":""}`}>
                    <svg className="comment-mekong-watermark" viewBox="0 0 200 100" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M5 75Q35 65 65 75T125 75T195 75M0 88Q40 78 80 88T160 88T200 88M100 69Q130 88 160 69Z M130 68L118 48M28 75Q37 48 31 20M31 20Q12 3 5 23M31 20Q52 0 64 22M31 20Q11 20 6 37M31 20Q53 19 62 35M174 70Q167 45 173 21M173 21Q151 3 143 22M173 21Q194 4 199 23M173 21Q152 20 145 37M173 21Q190 24 198 39"/></svg>
                    <AuthorLink handle={c.profiles?.handle} className="comment-avatar"><Avatar name={c.profiles?.username} url={avatarOf(c.user_id, c.profiles?.avatar_path)} frame={frameOf(c.user_id)} badge={<UserIdentityCorner userId={c.user_id}/>} /></AuthorLink>
                    <div className="comment-content">
                      <div className="comment-author"><AuthorLink handle={c.profiles?.handle}><strong><MemberIdentity name={c.profiles?.username} userId={c.user_id} badgeOnly/></strong></AuthorLink><time dateTime={c.created_at}>· {new Date(c.created_at).toLocaleString(language === "en" ? "en-GB" : "vi-VN", {day:"numeric",month:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"})}</time>{c.parent_id && <span className="comment-reply-label">{t.reply}</span>}</div>
                      <TranslatedContent kind="comment" id={c.id} original={c.body} compactControls/>
                    </div>
                    <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" className="comment-menu" aria-label={language === "en" ? "Comment options" : "Tuỳ chọn bình luận"}><MoreHorizontal size={18}/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={()=>requireUser(()=>{setReportedComment(c.id);setReporting(true);})}><Flag size={16}/>{t.report}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
                    <div className="comment-actions"><EmojiReactions compact rows={c.comment_reactions} userId={user?.id} disabled={commentReaction.isPending} onReact={reaction => requireUser(() => commentReaction.mutate({ id: c.id, reaction }))}/>
                    <Button
                      type="button" variant="ghost" size="icon" aria-label={t.reply} title={t.reply}
                      disabled={!canComment}
                      onClick={() => requireUser(() => {setParentId(c.id);commentEditor.current?.focus();})}
                    >
                      <CornerUpLeft size={18}/>
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={t.report} title={t.report} onClick={() => requireUser(() => { setReportedComment(c.id); setReporting(true); })}><Flag size={18}/></Button></div>
                  </div>
                ))}
              </div>
              {canComment && <form
                className="comment-input-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  requireUser(() => submitComment.mutate());
                }}
              >
                <div className="comment-input-pill"><Avatar name={user?.user_metadata?.['username'] ?? ""} url={extras.data?.avatarUrl}/>
                <Input ref={commentEditor}
                  aria-label={t.comment}
                  maxLength={1000}
                  placeholder={parentId ? `${t.reply}…` : language === "vi" ? "Thêm bình luận…" : "Add a comment…"}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
                <EmojiInsertButton editor={commentEditor} onChange={setComment}/></div>
                <Button type="submit" size="icon" className="comment-send" aria-label={t.comment} disabled={submitComment.isPending || !comment.trim()}>
                  <Send className={submitComment.isPending ? "animate-pulse" : ""} />
                </Button>
              </form>}
            </section>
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
