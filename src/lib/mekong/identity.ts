import { explorerRank, explorerRanks } from "./explorer";
export type IdentityRow = { user_id: string; kind: string; explorer: number; businesses: unknown };
export type Business = { id: string; name: string; name_vi: string | null };
export type Identity =
  | { kind: "founder"; level: number; explorer: number; rank: ReturnType<typeof explorerRank> }
  | { kind: "business"; businesses: Business[] }
  | { kind: "individual"; level: number; explorer: number; rank: ReturnType<typeof explorerRank> };
/** Founder first, then founder-approved verified business ownership, otherwise the explorer rank from verified check-ins. */
export function identityOf(row: IdentityRow | null | undefined): Identity {
  const n = Math.max(0, row?.explorer ?? 0), rank = explorerRank(n);
  // Founders also carry an explorer rank, like every member.
  if (row?.kind === "founder") return { kind: "founder", explorer: n, rank, level: rankLevel(n) };
  const businesses = Array.isArray(row?.businesses) ? (row.businesses as Business[]).filter(b => b && typeof b.id === "string") : [];
  if (row?.kind === "business" && businesses.length) return { kind: "business", businesses };
  return { kind: "individual", explorer: n, rank, level: rankLevel(n) };
}
export function rankLevel(n: number) { const r = explorerRank(n).rank.min; return explorerRanks.findIndex(rank => rank.min === r); }
