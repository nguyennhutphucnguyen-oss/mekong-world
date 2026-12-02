export type CommentOrder = "newest" | "oldest" | "likes";
type SortableComment = { id: string; created_at: string; comment_reactions: { user_id: string }[] };
export function orderComments<T extends SortableComment>(comments: readonly T[], order: CommentOrder): T[] {
  const likes = (comment: T) => new Set(comment.comment_reactions.map(row => row.user_id)).size;
  return [...comments].sort((a, b) => {
    const date = a.created_at.localeCompare(b.created_at);
    return (order === "likes" ? likes(b) - likes(a) || -date : order === "oldest" ? date : -date) || a.id.localeCompare(b.id);
  });
}