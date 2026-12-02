import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { commentTree, commentBranchContains, visibleCommentReplies, commentRelativeTime, commentReplyBody, replyMentionTarget, type CommentTreeNode } from "@/lib/mekong/comment-threads";
import type { CommentOrder } from "@/lib/mekong/comment-order";
import type { Moment } from "@/lib/mekong/queries";
import { Avatar } from "./avatar";
import { AuthorLink } from "./author-link";
import { MemberIdentity, UserIdentityCorner } from "./identity-badge";
import { EmojiText } from "./emoji-text";
import { EmojiReactions } from "./emoji-reactions";
import { useContentTranslation } from "./use-content-translation";
import { useMekong } from "./context";
import { commentWords } from "@/lib/mekong/comment-copy";

type Comment = Moment["comments"][number];
type Props = {
  comments: Comment[]; order: CommentOrder; postAuthor: string; canReply: boolean; pendingReaction: boolean;
  focusComment?: string | undefined; avatarOf: (id: string, path?: string | null) => string | null | undefined;
  frameOf: (id: string) => string | null | undefined;
  onReply: (comment: Comment) => void; onReport: (id: string) => void; onReact: (id: string, reaction: string | null) => void;
};
export function CommentThreads(props: Props) {
  const { language } = useMekong(), words = commentWords[language === "en" ? "en" : "vi"];
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const byId = new Map(props.comments.map(c => [c.id, c]));
  function renderNode(node:CommentTreeNode<Comment>,depth:number):React.ReactNode {
    const reveal=expanded.has(node.id)||node.children.some(child=>commentBranchContains(child,props.focusComment));
    const replies=visibleCommentReplies(node.children,reveal),hidden=node.children.length-replies.length;
    return <div className={`comment-thread${node.children.length?" has-replies":""}`} data-depth={Math.min(depth,2)} key={node.id}>
      <CommentBubble {...props} comment={node.comment} replyTarget={byId.get(node.comment.parent_id??"")}/>
      {node.children.length>0&&<div className={`comment-thread-replies${depth>=2?" is-flat":""}`}>
        {hidden>0&&<Button type="button" variant="ghost" className="comment-more-replies" onClick={()=>setExpanded(previous=>new Set([...previous,node.id]))}>{words.moreReplies(hidden)}</Button>}
        {replies.map(child=>renderNode(child,depth+1))}
      </div>}
    </div>;
  }
  return <div className="comment-list">{commentTree(props.comments,props.order).map(node=>renderNode(node,0))}</div>;
}
function CommentBubble({ comment: c, replyTarget, ...props }: Props & { comment: Comment; replyTarget?: Comment | undefined }) {
  const { language } = useMekong(), en = language === "en";
  const words=commentWords[en?"en":"vi"];
  const translation = useContentTranslation({ kind: "comment", id: c.id, original: c.body });
  const translateLabel=translation.query.isFetching?"…":translation.query.data?translation.showOriginal?words.translation:words.original:words.translate;
  const [expanded, setExpanded] = useState(false), [long, setLong] = useState(false), body = useRef<HTMLParagraphElement>(null);
  const text = commentReplyBody(translation.text, replyTarget?.profiles?.username);
  const mention=replyMentionTarget(c,replyTarget);
  useEffect(() => {
    const element = body.current;
    if (!element) return;
    const measure = () => { if (!expanded) setLong(element.scrollHeight > element.clientHeight + 1); };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure); observer.observe(element); return () => observer.disconnect();
  }, [text, expanded]);
  return <div id={`comment-${c.id}`} className={`comment-item${replyTarget ? " is-reply" : ""}${props.focusComment === c.id ? " is-focused" : ""}`}>
    <AuthorLink handle={c.profiles?.handle} className="comment-avatar"><Avatar name={c.profiles?.username} url={props.avatarOf(c.user_id, c.profiles?.avatar_path)} frame={props.frameOf(c.user_id)} badge={<UserIdentityCorner userId={c.user_id}/>} /></AuthorLink>
    <div className="comment-content">
      <div className="comment-bubble">
        <div className="comment-author"><AuthorLink handle={c.profiles?.handle} className="comment-author-name"><strong><MemberIdentity name={c.profiles?.username} userId={c.user_id} badgeOnly/></strong></AuthorLink>{c.user_id === props.postAuthor && <span className="comment-post-author">{words.author}</span>}</div>
        <p ref={body} dir="auto" className={`comment-body${expanded ? "" : " line-clamp-4"}`}>{mention?.profiles?.handle&&<AuthorLink handle={mention.profiles.handle} className="comment-mention"><strong>{mention.profiles.username}</strong></AuthorLink>}{mention&&" "}<EmojiText text={text}/></p>
        {long && <Button type="button" variant="ghost" className="comment-expand-text" onClick={() => setExpanded(value => !value)}>{expanded ? words.seeLess : words.seeMore}</Button>}
        {translation.requested && translation.query.isError && <p role="status" className="comment-translation-error">{words.translationError}</p>}
      </div>
      <div className="comment-actions"><time dateTime={c.created_at} title={new Date(c.created_at).toLocaleString(en ? "en-GB" : "vi-VN")}>{commentRelativeTime(c.created_at, language)}</time><span aria-hidden="true">·</span>
        <CommentLike {...props} comment={c}/><span aria-hidden="true">·</span>
        <Button type="button" variant="ghost" disabled={!props.canReply} onClick={() => props.onReply(c)}>{words.reply}</Button><span aria-hidden="true">·</span>
        <Button type="button" variant="ghost" disabled={translation.query.isFetching} onClick={translation.toggle}>{translateLabel}</Button>
      </div>
    </div>
    <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" className="comment-menu" aria-label={words.options}><MoreHorizontal size={18}/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => props.onReport(c.id)}><Flag size={16}/>{words.report}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
  </div>;
}
function CommentLike({ comment, ...props }: Props & { comment: Comment }) {
  const { user } = useMekong();
  return <EmojiReactions compact rows={comment.comment_reactions} userId={user?.id} disabled={props.pendingReaction} onReact={reaction => props.onReact(comment.id, reaction)} />;
}