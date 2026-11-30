export function canReadMomentMedia(
  post: { status: string; user_id: string; is_draft?: boolean; media_visibility?: string },
  userId: string | null,
  isAdmin: boolean,
): boolean {
  if (post.is_draft || (post.media_visibility && post.media_visibility !== "public")) return userId !== null && post.user_id === userId;
  return post.status === "published" || (userId !== null && (post.user_id === userId || isAdmin));
}
