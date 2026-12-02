import { flushSync } from "react-dom";
import { DeferredInlinePostEditor as InlinePostEditor } from "./deferred-inline-post-editor";
import { PostPhotoDownload } from "./post-photo-download";
import { MemberPhotoLightbox } from "./member-photo-lightbox";
import { PostLocationChip } from "./post-location-chip";
import { EmojiText } from "./emoji-text";
import { POST_PRIVACY_COPY } from "./post-privacy-sheet";
import { MomentTile } from "./moment-tile";
import { sc } from "@/lib/mekong/share-copy";
import { ResharedCard, PollBlock } from "./share-parts";
import { formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useIdentity, IdentityCorner, MemberIdentity } from "./identity-badge";
import { capabilityAllows } from "@/lib/mekong/content-privacy";
import { setMemberBlocked } from "@/lib/mekong/content-privacy.functions";
import { siteOrigin } from "@/lib/mekong/site-url";
import { CountryFlag } from "@/components/mekong/country-flag";
import { trustedMetrics } from "@/lib/mekong/fraud";
import { MediaControls } from "./media-controls";
import { Link } from "@tanstack/react-router";
import { readAttachments, readItems, currencyTotals } from "@/lib/mekong/feedback-validation";
import { Money } from "./money";
import { useEffect, useRef, useState } from "react";
import { EmojiInsertButton } from "./emoji-picker";
import { CommentThreads } from "./comment-threads";
import { reactToComment } from "@/lib/mekong/comment-reactions.functions";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MoreHorizontal, Pencil, Ban, MessageCircle, Share2, Flag, MapPin, Star, Send, Trash2, Bookmark, Pin, Globe2, Users, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MomentMedia } from "./media";
import {
  addComment,
  reportMoment,
  deleteMoment,
  toggleSavedPost,
  setReaction,
} from "@/lib/mekong/data.functions";
import { discoveryQuery, type Moment } from "@/lib/mekong/queries";
import { Avatar } from "./avatar";
import { AuthorLink } from "./author-link";
import { ReactionButton, ReactionCount, MediaFrame } from "./post-parts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { canManagePost, relativeTime } from "@/lib/mekong/post-menu";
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
import { refreshMomentQueries } from "@/lib/mekong/moment-sync";
import { type CommentOrder } from "@/lib/mekong/comment-order";
import { ChevronDown, X } from "lucide-react";
import { commentWords } from "@/lib/mekong/comment-copy";
export function MomentCard({ moment: incomingMoment, photoTile = false, onOpen, avatars, focusComment, profileTile=false, pinned=false, detail=false }: { moment: Moment; photoTile?: boolean; onOpen?: () => void; avatars?: Record<string, string>; focusComment?: string | undefined; profileTile?:boolean; pinned?: boolean; detail?: boolean }) {
 const [editedPost,setEditedPost]=useState<Moment|null>(null),[editing,setEditing]=useState(false),inlineEditor=useRef<HTMLTextAreaElement>(null);
 const moment=editedPost&&editedPost.id===incomingMoment.id&&editedPost.revision>=incomingMoment.revision?editedPost:incomingMoment;
 const uiCopy = useUiCopy();

  const { t, user, language } = useMekong();
  const attachments = readAttachments(moment.attachments);
  const items = readItems(moment.review_items);
  const provenance = readProvenance(moment.photo_provenance);
  const [commentsOpen, setCommentsOpen] = useState(detail);
  const [commentOrder, setCommentOrder] = useState<CommentOrder>("newest");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [photoOpen,setPhotoOpen]=useState<number|null>(null);
  const [shareEvidenceOpen, setShareEvidenceOpen] = useState(false);
  const [newCommentId,setNewCommentId]=useState<string|null>(null);
  const focusedComment=newCommentId??focusComment;
  useEffect(()=>{
    if(!focusedComment)return;
    if(!commentsOpen){setCommentsOpen(true);return;}
    const frame=requestAnimationFrame(()=>document.getElementById(`comment-${focusedComment}`)?.scrollIntoView({block:"center",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
    return()=>cancelAnimationFrame(frame);
  },[focusedComment,commentsOpen,moment.id,moment.comments.length]);

  const [comment, setComment] = useState("");
  const [recentComments,setRecentComments]=useState<Moment["comments"]>([]);
  const commentEditor = useRef<HTMLInputElement>(null);
  const [parentId, setParentId] = useState<string | null>(null);
  const [mentionChip,setMentionChip]=useState(true);
  const [reporting, setReporting] = useState(false);
  const [reportedComment, setReportedComment] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const client = useQueryClient();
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
  const myRow = moment.likes.find((l) => l.user_id === user?.id);
  const myReaction = myRow ? reactionOf(myRow.reaction_emoji ?? myRow.reaction) : null;
  const [captionOpen, setCaptionOpen] = useState(false);
  const publishedComments = [...moment.comments,...recentComments.filter(c=>!moment.comments.some(existing=>existing.id===c.id))].filter((c) => c.status === "published");
  useEffect(()=>setRecentComments(previous=>previous.filter(c=>!moment.comments.some(existing=>existing.id===c.id))),[moment.comments]);
  const reactFn = useServerFn(setReaction);
  const react = useMutation({ mutationFn: (r: ReactionId) => reactFn({ data: { post_id: moment.id, current: myReaction, reaction: r } }), onSuccess: () => refresh(), onError: (e) => toast.error(e.message) });
  function refresh() {
    refreshMomentQueries(client);
  }
  const submitComment = useMutation({
    mutationFn: () =>
      commentFn({ data: { post_id: moment.id, body: comment, parent_id: parentId } }),
    onSuccess: (result) => {
      if (result.status !== "hidden") { setComment(""); setParentId(null); }
      if (result.status === "published") { const stored=result.comment;if(stored)setRecentComments(previous=>[...previous,stored]);setNewCommentId(result.id); }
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
              <CommentThreads comments={publishedComments} order={commentOrder} postAuthor={moment.user_id} canReply={canComment} pendingReaction={commentReaction.isPending} focusComment={focusedComment} avatarOf={avatarOf} frameOf={frameOf} onReact={(id,reaction)=>requireUser(()=>commentReaction.mutate({id,reaction}))} onReport={id=>requireUser(()=>{setReportedComment(id);setReporting(true);})} onReply={c=>requireUser(()=>{flushSync(()=>{setParentId(c.id);setMentionChip(true);});commentEditor.current?.focus();commentEditor.current?.scrollIntoView({block:"center",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});})}/>
              {parentId&&<div className="comment-replying-to"><span>{commentWords[language].replyingTo} <strong>{publishedComments.find(c=>c.id===parentId)?.profiles?.username}</strong></span><Button type="button" size="icon" variant="ghost" aria-label={commentWords[language].cancelReply} onClick={()=>{setParentId(null);setComment("");commentEditor.current?.focus();}}><X size={16}/></Button></div>}
              {canComment && <form
                className="comment-input-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  requireUser(() => submitComment.mutate());
                }}
              >
                <div className="comment-input-pill"><Avatar name={user?.user_metadata?.['username'] ?? ""} url={extras.data?.avatarUrl}/>
                {parentId&&mentionChip&&publishedComments.find(c=>c.id===parentId)?.user_id!==user?.id&&<Button type="button" variant="secondary" className="comment-mention-chip" onClick={()=>setMentionChip(false)} aria-label={commentWords[language].removeMention}>{publishedComments.find(c=>c.id===parentId)?.profiles?.username}<X size={12}/></Button>}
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
