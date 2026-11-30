// Tiers: 1 = same locality (community/places/landmarks ≤10 km), 2 = nearby region (≤50 km), 3 = same country.
export type CoverTier = 1 | 2 | 3;
export const FREE_COVER_LICENSE = /^(cc0|public domain|pd|cc by(-sa)? \d(\.\d)?)/i;
export function allowedCoverLicense(name: string) { return FREE_COVER_LICENSE.test(name.trim()) && !/nc|nd/i.test(name); }
/** Use the most local tier that has photos; widen only while fewer than two photos are available. */
export function selectCoverPool<T extends { tier: CoverTier }>(candidates: T[], min = 2): T[] {
  const pool: T[] = [];
  for (const tier of [1, 2, 3] as const) {
    if (pool.length >= min) break;
    pool.push(...candidates.filter(c => c.tier === tier));
  }
  return pool;
}
