export const NEWS_PAGE_SIZE = 10;
export const HOME_NEWS_PREVIEW_SIZE = 6;
export const NEWS_POLL_MS = 30000;
export const HOME_POST_PUBLISHED = "mekong-home-post-published";
export function uniqueNews<T extends { post: { id: string } }>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter(row => !seen.has(row.post.id) && !!seen.add(row.post.id));
}