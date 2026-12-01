/** Edit/Delete and status pills belong to the author only. */
export const canManagePost = (viewerId: string | null | undefined, authorId: string) => !!viewerId && viewerId === authorId;
/** Authors see a small status pill only for states that need attention. */
export function authorStatusPill(p: { is_draft: boolean | null; status: string }): "draft" | "pending" | "rejected" | null {
  if (p.is_draft) return "draft";
  if (p.status === "pending") return "pending";
  if (p.status === "hidden" || p.status === "rejected") return "rejected";
  return null;
}
export function relativeTime(iso: string, lang: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  const rtf = new Intl.RelativeTimeFormat(lang === "vi" ? "vi" : lang, { numeric: "auto" });
  if (s < 60) return rtf.format(-s, "second");
  if (s < 3600) return rtf.format(-Math.floor(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), "hour");
  if (s < 604800) return rtf.format(-Math.floor(s / 86400), "day");
  return new Date(iso).toLocaleDateString(lang === "vi" ? "vi-VN" : lang);
}
