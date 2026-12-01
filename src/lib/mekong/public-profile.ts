/** Rules for what a visitor may see on another member's public profile. */
export type VisitorPostLike = { status: string; is_draft: boolean | null; media_visibility: string | null; is_feedback?: boolean | null; audience?: string | null; forum_country?: string | null };
export function visibleToVisitor(p: VisitorPostLike) {
  return (p.audience ?? "public") === "public" && p.status === "published" && !p.is_draft && (p.media_visibility ?? "public") === "public";
}
/** Public handle: linked Pi username first, otherwise the member's @handle. */
export function publicHandle(piUsername: string | null | undefined, handle: string) {
  return (piUsername && piUsername.trim()) || handle;
}
