import { trustedMetrics } from "@/lib/mekong/fraud";
import { Link } from "@tanstack/react-router";
import { readAttachments, readItems, currencyTotals } from "@/lib/mekong/feedback-validation";
import { originalPrice } from "@/lib/mekong/place-validation";
import { PriceConversion } from "./price-conversion";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Heart, MessageCircle, Share2, Flag, MapPin, Star, Send, Trash2, Bookmark, UserPlus, UserCheck } from "lucide-react";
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
} from "@/lib/mekong/data.functions";
import { discoveryQuery, type Moment } from "@/lib/mekong/queries";
import { Avatar } from "./avatar";
import { useProfileExtras } from "./use-profile-extras";
import { ModerationNotice } from "./moderation-notice";
import { useMekong } from "./context";
import { readProvenance } from "@/lib/mekong/gallery-validation";
import { countryFlag, countryName } from "@/lib/mekong/countries";
import { PostTrust } from "./trust-indicators";
import { usePassportIdentities } from "./use-passport";
import { ShareEvidence } from "./share-evidence";
import { TranslatedContent } from "./translated-content";
import { BeautyFlowSettings, BeautyMystery } from "./beauty-flow-settings";
import { beautySettingsQuery } from "@/lib/mekong/flow.queries";
export function MomentCard({ moment, photoTile = false, onOpen, avatars }: { moment: Moment; photoTile?: boolean; onOpen?: () => void; avatars?: Record<string, string> }) {
  const { t, user, language } = useMekong();
  const attachments = readAttachments(moment.attachments);
  const items = readItems(moment.review_items);
  const provenance = readProvenance(moment.photo_provenance);
  const beautySettings = useQuery({...beautySettingsQuery,enabled:moment.is_gallery});
  const mystery = beautySettings.data?.find(p=>p.post_id===moment.id&&p.mystery);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareEvidenceOpen, setShareEvidenceOpen] = useState(false);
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
      toast.success(language === "en" ? "Moment deleted" : "Đã xóa khoảnh khắc");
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
          ? language === "en" ? "Removed from saved" : "Đã bỏ lưu"
          : language === "en" ? "Saved to your profile" : "Đã lưu vào hồ sơ",
      );
    },
    onError: (e) => toast.error(e.message),
  });
  const liked = moment.likes.some((l) => l.user_id === user?.id);
  function refresh() {
    client.invalidateQueries({ queryKey: ["flow"] });
    client.invalidateQueries({ queryKey: ["beauty-flow-settings"] });
    client.invalidateQueries({ queryKey: ["discovery"] });
    client.invalidateQueries({ queryKey: ["gallery"] });
    client.invalidateQueries({ queryKey: ["forum"] });
    client.invalidateQueries({ queryKey: ["private"] });
    client.invalidateQueries({ queryKey: ["passport-identity"] });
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
      toast.success(language === "en" ? "Report submitted for review." : "Đã gửi báo cáo.");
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
  async function share() {
    const url = moment.forum_country ? `${window.location.origin}/world/${moment.forum_country}?post=${moment.id}` : moment.is_gallery ? `${window.location.origin}/gallery?photo=${moment.id}` : moment.is_flow ? `${window.location.origin}/flow?post=${moment.id}` : `${window.location.origin}/community?moment=${moment.id}`;
    try {
      if (navigator.share)
        await navigator.share({ title: "MEKONG WORLD", text: moment.body.slice(0, 120), url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success(language === "en" ? "Link copied" : "Đã sao chép liên kết");
      }
      if (user && user.id !== moment.user_id)
        toast(language === "en" ? "Shared links earn Points only after evidence review." : "Chia sẻ chỉ nhận điểm sau xét duyệt minh chứng.", {
          action: { label: language === "en" ? "Verify share" : "Xác minh", onClick: () => setShareEvidenceOpen(true) },
        });
    } catch {}
  }
  return (
    <article className={`moment-card ${moment.is_gallery ? "gallery-photo" : ""} ${photoTile ? "gallery-tile" : ""}`}>
      {shareEvidenceOpen && <ShareEvidence postId={moment.id} en={language === "en"} onClose={() => setShareEvidenceOpen(false)} />}
      <header className="moment-header">
        <div className="moment-author">
          <Avatar
            name={moment.profiles?.username}
            url={avatarOf(moment.user_id, moment.profiles?.avatar_path)}
            frame={frameOf(moment.user_id)}
          />
          <div className="min-w-0">
            <strong>{moment.profiles?.username ?? "Explorer"}</strong>
            {moment.profiles?.handle && <em className="handle">@{moment.profiles.handle}</em>}
            <small>
              {new Date(moment.created_at).toLocaleDateString(
                language === "vi" ? "vi-VN" : "en-US",
              )}{" "}
              · {moment.language.toUpperCase()}
            </small>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!photoTile && user && user.id !== moment.user_id && (
            <Button
              variant={following ? "secondary" : "outline"}
              size="sm"
              disabled={follow.isPending}
              onClick={() => follow.mutate()}
            >
              {following ? <UserCheck /> : <UserPlus />}
              <span className="hidden sm:inline">
                {following
                  ? language === "en" ? "Following" : "Đang theo dõi"
                  : language === "en" ? "Follow" : "Theo dõi"}
              </span>
            </Button>
          )}
          <span className={`status-pill ${photoTile ? "hidden" : ""}`}>
            {moment.is_draft ? (language === "en" ? "Draft" : "Bản nháp") : moment.status === "pending"
              ? t.pending
              : moment.status === "hidden"
                ? t.hidden
                : t.published}
          </span>
          {!photoTile && user?.id === moment.user_id && <Button asChild variant="outline" size="sm">{moment.is_simple_moment ? <Link to="/create" search={{edit:moment.id}}>{language === "en" ? "Edit" : "Sửa"}</Link> : moment.is_flow ? <Link to="/flow/upload" search={{edit:moment.id}}>{language === "en" ? "Edit" : "Sửa"}</Link> : moment.forum_country ? <Link to="/world/compose" search={{edit:moment.id}}>{language === "en" ? "Edit" : "Sửa"}</Link> : moment.is_gallery ? <Link to="/gallery/upload" search={{edit:moment.id}}>{language === "en" ? "Edit" : "Sửa"}</Link> : <Link to="/create" search={{edit:moment.id}}>{language === "en" ? "Edit" : "Sửa"}</Link>}</Button>}
          {!photoTile && user?.id === moment.user_id && (
            <Button
              variant="ghost"
              size="icon"
              title={language === "en" ? "Delete moment" : "Xóa khoảnh khắc"}
              aria-label={language === "en" ? "Delete moment" : "Xóa khoảnh khắc"}
              disabled={remove.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    language === "en"
                      ? "Delete this moment and its uploaded media?"
                      : "Xóa khoảnh khắc và ảnh hoặc video đã tải lên?",
                  )
                )
                  remove.mutate();
              }}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      </header>
      <div className="moment-content">
        {moment.forum_country && <Link className="forum-post-country" to="/world/$country" params={{ country: moment.forum_country }}>{countryFlag(moment.forum_country)} {countryName(moment.forum_country, language)}</Link>}
        {moment.business_name && <h3>{moment.business_name}</h3>}
        {moment.status === "published" ? <TranslatedContent kind="post" id={moment.id} original={moment.body} source={moment.language}/> : <p>{moment.body}</p>}
        <PostTrust post={moment}/>
        {!photoTile&&moment.is_gallery&&user?.id===moment.user_id&&<BeautyFlowSettings postId={moment.id}/>}
        {!photoTile&&mystery&&<BeautyMystery postId={moment.id} authorId={moment.user_id} kind={mystery.answer_kind}/>}
        {provenance && <div className="gallery-credit"><span className="flex items-center gap-1"><MapPin size={13}/>{[provenance.locality, provenance.province].filter(Boolean).join(" · ")}</span>{provenance.source === "external" && <span>© {provenance.credit} · <a href={provenance.source_url} target="_blank" rel="noopener noreferrer">{language === "en" ? "Source" : "Nguồn"} ↗</a> · {provenance.license}</span>}</div>}
        {items.length>0&&<div className="feedback-item-list">{items.map((item,n)=><div key={n}><span>{item.name}</span><strong>{originalPrice(item.amount,item.currency,language)}</strong><PriceConversion amount={item.amount} currency={item.currency}/></div>)}{Object.entries(currencyTotals(items)).map(([currency,amount])=><div className="feedback-total" key={currency}><strong>{language==="en"?"Total":"Tổng"}: {originalPrice(amount,currency,language)}</strong><PriceConversion amount={amount} currency={currency}/></div>)}</div>}
        {items.length===0&&moment.price_vnd!==null&&<div className="feedback-total"><strong>{originalPrice(moment.price_vnd,"VND",language)}</strong><PriceConversion amount={moment.price_vnd} currency="VND"/></div>}
        <div className="moment-details">
          {moment.metric_eligible && moment.rating && (
            <span>
              <Star size={13} className="text-gold" />
              {moment.rating}/5
            </span>
          )}
          {moment.food_name && <span>{moment.food_name}</span>}
          {moment.price_vnd !== null && <span>{moment.price_vnd.toLocaleString("vi-VN")} ₫</span>}
          {moment.address && (
            <span>
              <MapPin size={12} />
              {moment.address}
            </span>
          )}
          {moment.visit_date && <span>{moment.visit_date}</span>}
          {(moment.google_maps_url || (moment.latitude!==null && moment.longitude!==null)) && <a target="_blank" rel="noopener noreferrer" href={moment.google_maps_url || `https://www.google.com/maps/dir/?api=1&destination=${moment.latitude},${moment.longitude}`}>Google Maps ↗</a>}
          {moment.place_id&&<Link to="/places/$id" params={{id:moment.place_id}}>{language==="en"?"Place & feedback":"Địa điểm và phản hồi"}</Link>}
          {moment.suggested_place&&<span>{language==="en"?"Suggested place":"Đề xuất địa điểm"}: {moment.suggested_place}</span>}
        </div>
      </div>
      {photoTile ? <Button variant="ghost" className="gallery-open" aria-label={language === "en" ? "View photo fullscreen" : "Xem ảnh toàn màn hình"} onClick={onOpen}><MomentMedia postId={moment.id} path={moment.media_path} type="image" alt={moment.body || provenance?.locality || provenance?.province || "Mekong Delta"}/></Button> : attachments.length ? <div className="feedback-gallery">{attachments.map((a,index)=><figure key={a.path}><MomentMedia postId={moment.id} path={a.path} type={a.type} alt={a.caption||provenance?.province||moment.business_name} index={index}/>{a.caption&&!moment.is_gallery&&<figcaption>{a.caption}</figcaption>}</figure>)}</div> : <MomentMedia postId={moment.id} path={moment.media_path} type={moment.media_type} alt={moment.business_name||"Mekong moment"}/>}

      {user?.id === moment.user_id && !moment.is_draft && moment.status !== "published" && <ModerationNotice kind="post" id={moment.id} status={moment.status} reason={moment.moderation_reason} />}
      {moment.status === "published" && (
        <>
          <div className="moment-actions">
            <Button
              variant="ghost"
              aria-label={language === "en" ? "Like moment" : "Thích khoảnh khắc"}
              onClick={() => requireUser(() => like.mutate())}
              disabled={like.isPending}
            >
              <Heart className={liked ? "text-lotus" : ""} fill={liked ? "currentColor" : "none"} />
              {trustedMetrics(moment.likes).length}
            </Button>
            <Button variant="ghost" aria-label={language === "en" ? "Comments" : "Bình luận"} onClick={() => setCommentsOpen(!commentsOpen)}>
              <MessageCircle />
              {trustedMetrics(moment.comments).filter((c) => c.status === "published").length}
            </Button>
            {moment.status === "published" && (
              <Button
                variant="ghost"
                aria-label={language === "en" ? "Save post" : "Lưu bài viết"}
                title={language === "en" ? "Save post" : "Lưu bài viết"}
                disabled={save.isPending}
                onClick={() => requireUser(() => save.mutate())}
              >
                <Bookmark className={saved ? "text-gold" : ""} fill={saved ? "currentColor" : "none"} />
              </Button>
            )}
            <Button variant="ghost" aria-label={t.shareAction} onClick={share}>
              <Share2 />
              {!photoTile && t.shareAction}
            </Button>
            <Button variant="ghost" aria-label={t.report} onClick={() => requireUser(() => { setReportedComment(null); setReporting(!reporting); })}>
              <Flag />
              {!photoTile && t.report}
            </Button>
          </div>
          {commentsOpen && (
            <>
              <div className="comment-list">
                {moment.comments.filter((c) => c.status === "published").map((c) => (
                  <div key={c.id} className={`comment-item ${c.parent_id ? "ml-5" : ""}`}>
                    <strong className="comment-author">
                      <Avatar name={c.profiles?.username} url={avatarOf(c.user_id, c.profiles?.avatar_path)} frame={frameOf(c.user_id)} />
                      {c.profiles?.username}
                      {c.parent_id && ` · ${t.reply}`}
                    </strong>
                    <TranslatedContent kind="comment" id={c.id} original={c.body}/>
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => requireUser(() => setParentId(c.id))}
                    >
                      {t.reply}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => requireUser(() => { setReportedComment(c.id); setReporting(true); })}><Flag size={14} />{t.report}</Button>
                  </div>
                ))}
              </div>
              <form
                className="comment-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  requireUser(() => submitComment.mutate());
                }}
              >
                <Input
                  aria-label={t.comment}
                  maxLength={1000}
                  placeholder={parentId ? `${t.reply}…` : t.comment}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
                <Button size="icon" aria-label={t.comment} disabled={submitComment.isPending}>
                  <Send className={submitComment.isPending ? "animate-pulse" : ""} />
                </Button>
              </form>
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
                placeholder={language === "en" ? "Reason for reporting" : "Lý do báo cáo"}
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
