import { orderComments, type CommentOrder } from "./comment-order";

type ThreadComment = { id: string; parent_id: string | null; created_at: string; comment_reactions: { user_id: string }[] };
export function commentThreads<T extends ThreadComment>(comments: readonly T[], order: CommentOrder) {
  const byId = new Map(comments.map(c => [c.id, c]));
  const groups = new Map<string, { root: T; replies: T[] }>();
  for (const comment of byId.values()) {
    let root = comment;
    const path: string[] = [];
    while (root.parent_id && byId.has(root.parent_id)) {
      const loop = path.indexOf(root.id);
      if (loop >= 0) {
        const key = path.slice(loop).sort()[0];
        root = (key ? byId.get(key) : undefined) ?? root;
        break;
      }
      path.push(root.id);
      const parent = byId.get(root.parent_id);
      if (!parent) break;
      root = parent;
    }
    const group = groups.get(root.id) ?? { root, replies: [] };
    if (comment.id !== root.id) group.replies.push(comment);
    groups.set(root.id, group);
  }
  return orderComments([...groups.values()].map(g => g.root), order).flatMap(root => {
    const group = groups.get(root.id);
    return group ? [{ root, replies: orderComments(group.replies, "oldest") }] : [];
  });
}

export function visibleCommentReplies<T extends { id: string }>(replies: readonly T[], expanded: boolean, focused?: string) {
  return expanded || replies.some(r => r.id === focused) ? [...replies] : replies.slice(-2);
}

export type CommentTreeNode<T> = { id: string; comment: T; children: CommentTreeNode<T>[] };
/** Keep the real parent relation; only the indentation is clamped in the view. */
export function commentTree<T extends ThreadComment>(comments: readonly T[], order: CommentOrder): CommentTreeNode<T>[] {
  return commentThreads(comments, order).map(thread => {
    const members=[thread.root,...thread.replies],byParent=new Map<string,T[]>();
    for(const c of members){if(c.id===thread.root.id||!c.parent_id)continue;const list=byParent.get(c.parent_id)??[];list.push(c);byParent.set(c.parent_id,list);}
    const build=(comment:T,ancestors:Set<string>):CommentTreeNode<T>=>({id:comment.id,comment,children:orderComments(byParent.get(comment.id)??[],"oldest").filter(c=>!ancestors.has(c.id)).map(c=>build(c,new Set([...ancestors,c.id])))});
    return build(thread.root,new Set([thread.root.id]));
  });
}
export function commentBranchContains<T>(node:CommentTreeNode<T>,id:string|undefined):boolean {
  return !!id&&(node.id===id||node.children.some(child=>commentBranchContains(child,id)));
}

export function commentRelativeTime(iso: string, language: string, now = Date.now()) {
  const date = new Date(iso), age = Math.max(0, now - date.getTime()), en = language === "en";
  if (!Number.isFinite(age)) return "";
  if (age < 60000) return en ? "Just now" : "Vừa xong";
  if (age < 3600000) return `${Math.floor(age / 60000)} ${en ? "min" : "phút"}`;
  if (age < 86400000) return `${Math.floor(age / 3600000)} ${en ? "hr" : "giờ"}`;
  const today = new Date(now), yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return en ? "Yesterday" : "Hôm qua";
  if (age <= 7 * 86400000) return `${Math.floor(age / 86400000)} ${en ? "days" : "ngày"}`;
  return date.toLocaleDateString(en ? "en-GB" : "vi-VN", { day: "numeric", month: "numeric", year: "numeric" });
}

export function commentReplyBody(body: string, targetName: string | null | undefined) {
  const prefix = targetName ? `${targetName} ` : "";
  return prefix && body.startsWith(prefix) ? body.slice(prefix.length) : body;
}
export function replyMentionTarget<T extends {user_id:string}>(comment:T,parent:T|undefined):T|undefined {return parent&&parent.user_id!==comment.user_id?parent:undefined;}