import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import type React from "react";
import { explorerRanks } from "@/lib/mekong/explorer";
import junior from "@/assets/badges/rank-junior.webp";
import traveler from "@/assets/badges/rank-traveler.webp";
import advanced from "@/assets/badges/rank-advanced.webp";
import professional from "@/assets/badges/rank-professional.webp";
import international from "@/assets/badges/rank-international.webp";
import global from "@/assets/badges/rank-global.webp";
import ambassador from "@/assets/badges/rank-ambassador.webp";
import legend from "@/assets/badges/rank-legend.webp";
import crown from "@/assets/badges/founder-crown.webp";

const artwork = { junior, traveler, advanced, professional, international, global, ambassador, legend };
export const RANK_THEMES = explorerRanks.map(rank => ({ ...rank, image: artwork[rank.key],
  a: `var(--explorer-${rank.key})`, b: `var(--explorer-${rank.key}-light)`,
  soft: `var(--explorer-${rank.key}-soft)`, ink: `var(--explorer-${rank.key}-ink)` }));
function themeAt(index: number) {
  return RANK_THEMES[Math.min(Math.max(Number.isFinite(index) ? Math.floor(index) : 0, 0), RANK_THEMES.length - 1)] ?? RANK_THEMES[0];
}
export function rankTheme(index: number) {
  const t = themeAt(index);
  if (!t) return {};
  return { "--rank-a": t.a, "--rank-b": t.b, "--rank-soft": t.soft, "--rank-ink": t.ink } as React.CSSProperties;
}
function Sparkles() { return <><i className="badge-sparkle"/><i className="badge-sparkle"/><i className="badge-sparkle"/></>; }
export function RankEmblem({ index, size = 20, en = false }: { index: number; size?: number; en?: boolean }) {
  const t = themeAt(index);
  if (!t) return null;
  return <span className="rank-emblem badge-shine" style={{ width: size, height: Math.round(size * 25 / 22) }} role="img" aria-label={en ? t.en : t.vi}>
    <img src={t.image} alt="" loading="lazy" decoding="async" width={size} height={Math.round(size * 25 / 22)}/>
    {t.min >= 100 && <Sparkles/>}
  </span>;
}
export function FounderCrown({ profile = false, en = false }: { profile?: boolean; en?: boolean }) {
 const uiCopy = useUiCopy();

  return <span className="founder-crown badge-shine" role="img" aria-label={en ? uiCopy.u_d771825cf4 : uiCopy.u_d771825cf4}>
    <img src={crown} alt="" loading="lazy" decoding="async" width={profile ? 34 : 24} height={profile ? 26 : 18}/><Sparkles/>
  </span>;
}
