/** Trusted reviews (high-rank explorers) are listed first, otherwise keeping the original order. */
export function trustedFirst<T extends { id: string }>(posts: readonly T[], trustedIds: readonly string[]): T[] {
  const set = new Set(trustedIds);
  return [...posts.filter(p => set.has(p.id)), ...posts.filter(p => !set.has(p.id))];
}
/** Minimum verified check-ins for rank 3 "Nhà Thám Hiểm Ưu Tú", the trusted-review threshold (mirrored in place_review_summary). */
export const TRUSTED_REVIEW_MIN_CHECKINS = 30;
