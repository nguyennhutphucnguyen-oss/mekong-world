/** Client-safe Founder Console helpers. */
export type Pair = [number, number];
export function kpiChange(pair: Pair | undefined) {
  if (!pair) return null; const [cur, prev] = pair;
  return prev > 0 ? Math.round((cur - prev) / prev * 100) : null;
}
export function returningRate(active: number, returning: number) { return active > 0 ? Math.round(returning / active * 100) : null; }
export function budgetState(designs: number, cost: number, budget: number | null) {
  const spent = Math.round(designs * cost * 100) / 100;
  if (!budget) return { spent, pct: null, warn: false };
  const pct = Math.round(spent / budget * 100);
  return { spent, pct, warn: pct >= 80 };
}
