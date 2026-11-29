export function canReadMomentMedia(
  post: { status: string; user_id: string },
  userId: string | null,
  isAdmin: boolean,
): boolean {
  return post.status === "published" || (userId !== null && (post.user_id === userId || isAdmin));
}
