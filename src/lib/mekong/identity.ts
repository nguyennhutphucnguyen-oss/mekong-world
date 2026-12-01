import { explorerRank } from "./explorer";
export type IdentityRow = { user_id: string; kind: string; explorer: number; businesses: unknown };
export type Business = { id: string; name: string; name_vi: string | null };
export type Identity =
  | { kind: "founder" }
  | { kind: "business"; businesses: Business[] }
  | { kind: "individual"; level: number; explorer: number; rank: ReturnType<typeof explorerRank> };
/** Founder first, then founder-approved verified business ownership, otherwise the explorer rank from verified check-ins. */
export function identityOf(row: IdentityRow | null | undefined): Identity {
  if (row?.kind === "founder") return { kind: "founder" };
  const businesses = Array.isArray(row?.businesses) ? (row.businesses as Business[]).filter(b => b && typeof b.id === "string") : [];
  if (row?.kind === "business" && businesses.length) return { kind: "business", businesses };
  const n = Math.max(0, row?.explorer ?? 0), rank = explorerRank(n);
  return { kind: "individual", explorer: n, rank, level: rankLevel(n) };
}
export function rankLevel(n: number) { const r = explorerRank(n).rank.min; return [0, 10, 30, 50, 100, 200, 300].indexOf(r); }
/** Bronze → legendary purple-gold; one colour pair per explorer rank. */
export const RANK_COLORS = [["#a0612b", "#d79a5e"], ["#7b8794", "#c4ccd4"], ["#b8860b", "#f2c94c"], ["#0f766e", "#2dd4bf"], ["#047857", "#34d399"], ["#1d4ed8", "#60a5fa"], ["#6b21a8", "#f2c94c"]] as const;
