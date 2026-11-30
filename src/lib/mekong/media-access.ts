export function canReadMomentMedia(
  post: { status: string; user_id: string; is_draft?: boolean },
  userId: string | null,
  isAdmin: boolean,
): boolean {
  if (post.is_draft) return userId !== null && post.user_id === userId;
  return post.status === "published" || (userId !== null && (post.user_id === userId || isAdmin));
}
