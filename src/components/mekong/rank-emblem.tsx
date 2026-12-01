import { useId } from "react";
import type React from "react";
/** Owner-approved explorer rank emblems: 1:1 port of the reference SVG generator. */
export const RANK_THEMES = [
  { key: "explorer", vi: "Nhà thám hiểm", en: "Explorer", min: 0, a: "#7A4A22", b: "#C98B52", soft: "#F7EEE6", ink: "#5A3517" },
  { key: "traveler", vi: "Lữ khách", en: "Traveler", min: 10, a: "#6B7783", b: "#D5DCE3", soft: "#F1F4F7", ink: "#3E4852" },
  { key: "adventurer", vi: "Nhà phiêu lưu", en: "Adventurer", min: 30, a: "#9A6B12", b: "#F1C866", soft: "#FBF4E2", ink: "#6B4A0B" },
  { key: "voyager", vi: "Người du hành", en: "Voyager", min: 50, a: "#0C5F63", b: "#55C2B6", soft: "#E6F5F3", ink: "#08474A" },
  { key: "world", vi: "Nhà thám hiểm thế giới", en: "World Explorer", min: 100, a: "#0A5233", b: "#3DBE7C", soft: "#E5F5EC", ink: "#073B25" },
  { key: "global", vi: "Người du hành toàn cầu", en: "Global Voyager", min: 200, a: "#13307A", b: "#5E8EF0", soft: "#E9EFFC", ink: "#0E2459" },
  { key: "legend", vi: "Nhà thám hiểm huyền thoại", en: "Legendary Explorer", min: 300, a: "#2E1460", b: "#7C4FD6", soft: "#F0EAFB", ink: "#22104A" },
] as const;
const GOLD_A = "#B8860B", GOLD_B = "#F6D77A";
const f = (n: number) => n.toFixed(1), rad = (d: number) => (d * Math.PI) / 180;

function star(cx: number, cy: number, n: number, r1: number, r2: number, rot = -90) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) { const r = i % 2 === 0 ? r1 : r2, ang = rad(rot + (i * 180) / n); pts.push(`${f(cx + r * Math.cos(ang))},${f(cy + r * Math.sin(ang))}`); }
  return pts.join(" ");
}
function ticks(cx: number, cy: number, rOut: number, rIn: number, n: number, w: number, color: string) {
  let s = "";
  for (let i = 0; i < n; i++) { const ang = rad((i * 360) / n); s += `<line x1="${f(cx + rIn * Math.cos(ang))}" y1="${f(cy + rIn * Math.sin(ang))}" x2="${f(cx + rOut * Math.cos(ang))}" y2="${f(cy + rOut * Math.sin(ang))}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`; }
  return s;
}
function laurel(cx: number, cy: number, r: number, color: string, side: number, leaves = 7) {
  let s = "";
  const [a0, a1] = side < 0 ? [105, 235] : [75, -55];
  const p0 = [cx + r * Math.cos(rad(a0)), cy + r * Math.sin(rad(a0))] as const, p1 = [cx + r * Math.cos(rad(a1)), cy + r * Math.sin(rad(a1))] as const;
  const sweep = side < 0 ? 1 : 0;
  s += `<path d="M${f(p0[0])} ${f(p0[1])} A${r} ${r} 0 0 ${sweep} ${f(p1[0])} ${f(p1[1])}" fill="none" stroke="${color}" stroke-width="1.2" stroke-linecap="round"/>`;
  for (let i = 0; i < leaves; i++) {
    const t = a0 + ((a1 - a0) * i) / (leaves - 1), tr = rad(t);
    for (const [off, tilt] of [[3.2, 1], [-3.2, -1]] as const) {
      const rr = r + off, x = cx + rr * Math.cos(tr), y = cy + rr * Math.sin(tr);
      const rot = t + 90 + (side < 0 ? 25 * tilt : -25 * tilt), size = 1 - i * 0.06;
      s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(1.9 * size)}" ry="${f(4.6 * size)}" fill="${color}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})"/>`;
    }
  }
  return s;
}
function compass(cx: number, cy: number, n: number, r1: number, r2: number, gid: string) {
  let s = `<polygon points="${star(cx, cy, n, r1, r2)}" fill="url(#${gid})"/>`;
  for (let i = 0; i < n; i++) {
    const ang = rad(-90 + (i * 360) / n), ang2 = rad(-90 + (i * 360) / n + 180 / n);
    s += `<polygon points="${cx},${cy} ${f(cx + r1 * Math.cos(ang))},${f(cy + r1 * Math.sin(ang))} ${f(cx + r2 * Math.cos(ang2))},${f(cy + r2 * Math.sin(ang2))}" fill="#fff" opacity=".22"/>`;
  }
  return s + `<circle cx="${cx}" cy="${cy}" r="${f(Math.max(2.2, r2 * 0.32))}" fill="#fff" opacity=".9"/>`;
}
/** Inner SVG markup (defs + body) for one rank; ids are prefixed so several emblems can share a page. */
export function emblemMarkup(i: number, prefix: string) {
  const r = RANK_THEMES[i]!, k = r.key, a = r.a, b = r.b;
  const gid = `${prefix}g${k}`, mid = `${prefix}m${k}`, gold = `${prefix}gold${k}`;
  const defs = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient><radialGradient id="${mid}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${b}" stop-opacity=".35"/><stop offset="1" stop-color="${a}" stop-opacity=".05"/></radialGradient><linearGradient id="${gold}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${GOLD_B}"/><stop offset="1" stop-color="${GOLD_A}"/></linearGradient></defs>`;
  const c = 48; let body = "";
  body += `<circle cx="${c}" cy="${c}" r="34" fill="url(#${mid})" stroke="url(#${gid})" stroke-width="3"/>`;
  if (i >= 1) body += ticks(c, c, 31, 27, i < 3 ? 8 : 16, i < 3 ? 1.6 : 1.1, a);
  if (i >= 2) body += `<circle cx="${c}" cy="${c}" r="38.5" fill="none" stroke="url(#${gid})" stroke-width="1.4" opacity=".9"/>`;
  if (i >= 4) body += `<g fill="none" stroke="${a}" stroke-width="1" opacity=".35"><ellipse cx="${c}" cy="${c}" rx="12" ry="26"/><ellipse cx="${c}" cy="${c}" rx="24" ry="26"/><line x1="${c - 26}" y1="${c}" x2="${c + 26}" y2="${c}"/><path d="M${c - 24} ${c - 11} Q${c} ${c - 16} ${c + 24} ${c - 11}"/><path d="M${c - 24} ${c + 11} Q${c} ${c + 16} ${c + 24} ${c + 11}"/></g>`;
  if (i === 3) body += `<path d="M${c - 24} ${c + 14} q6 -5 12 0 t12 0 t12 0 t12 0" fill="none" stroke="${a}" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>`;
  if (i >= 5) { const lc = i === 6 ? `url(#${gold})` : a; body += laurel(c, c, 43, lc, -1) + laurel(c, c, 43, lc, 1); }
  const r1 = i < 2 ? 22 : 24, r2 = i < 2 ? 6.5 : 7.5;
  if (i >= 2) body += `<polygon points="${star(c, c, 4, 15, 5, -45)}" fill="${a}" opacity=".55"/>`;
  body += compass(c, c, 4, r1, r2, gid);
  if (i === 6) {
    body += `<polygon points="${c - 10},${c - 38} ${c - 11},${c - 47} ${c - 5},${c - 42} ${c},${c - 49} ${c + 5},${c - 42} ${c + 11},${c - 47} ${c + 10},${c - 38}" fill="url(#${gold})" stroke="${GOLD_A}" stroke-width=".6" stroke-linejoin="round"/>`;
    body += `<circle cx="${c}" cy="${c - 42.5}" r="1.7" fill="#fff"/>`;
    body += `<circle cx="${c}" cy="${c}" r="34" fill="none" stroke="url(#${gold})" stroke-width="1.2"/>`;
  }
  if (i >= 5) { const rib = i === 6 ? `url(#${gold})` : `url(#${gid})`; body += `<path d="M${c - 13} ${c + 38} L${c + 13} ${c + 38} L${c + 10} ${c + 43} L${c + 13} ${c + 48} L${c - 13} ${c + 48} L${c - 10} ${c + 43} Z" fill="${rib}"/>`; }
  return defs + body;
}
export function rankTheme(index: number) {
  const t = RANK_THEMES[Math.min(Math.max(index, 0), 6)]!;
  return { "--rank-a": t.a, "--rank-b": t.b, "--rank-soft": t.soft, "--rank-ink": t.ink } as React.CSSProperties;
}
export function RankEmblem({ index, size = 20, en = false }: { index: number; size?: number; en?: boolean }) {
  const i = Math.min(Math.max(Math.floor(index), 0), 6), prefix = useId().replace(/[^a-zA-Z0-9]/g, "");
  const t = RANK_THEMES[i]!;
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -6 104 114" width={size} height={size} role="img" aria-label={en ? t.en : t.vi} className="rank-emblem" dangerouslySetInnerHTML={{ __html: emblemMarkup(i, prefix) }}/>;
}
