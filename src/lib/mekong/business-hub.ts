import { missingDetails } from "./business-templates";
/** Client-safe merchant-centre rules: profile checklist, to-do counts and period comparison. */
export type ChecklistInput = { name: string; description: string | null; cover: boolean; photos: number; located: boolean; hours: string | null; pricedItems: number; contact: string | null; links: number; piDeclared: boolean; template?: string | null; details?: unknown };
export type ChecklistKey = "basic" | "photos" | "map" | "hours" | "catalog" | "contact" | "pi";
export function businessChecklist(b: ChecklistInput): { key: ChecklistKey; done: boolean; view: string }[] {
  return [
    { key: "basic", done: !!b.name.trim() && !!b.description?.trim(), view: "details" },
    { key: "photos", done: b.cover && b.photos >= 3, view: "details" },
    { key: "map", done: b.located, view: "details" },
    { key: "hours", done: !!b.hours?.trim(), view: "details" },
    // Category templates use the same required list as registration validation and the approval sheet.
    { key: "catalog", done: b.template ? missingDetails(b.template, b.details).length === 0 : b.pricedItems >= 1, view: "details" },
    { key: "contact", done: !!b.contact?.trim() || b.links > 0, view: "details" },
    { key: "pi", done: b.piDeclared, view: "payments" },
  ];
}
export function checklistPercent(items: { done: boolean }[]) { return items.length ? Math.round(items.filter(i => i.done).length / items.length * 100) : 0; }
/** Owners may edit while pending; only founder approval publishes a business (enforced in finalize_connect_place). */
export function ownerCanEdit(status: "verified" | "pending" | "rejected", mine: boolean, contributor: boolean) { return status === "verified" ? mine : contributor || mine; }
/** Percent change vs previous period; null when either side is hidden or the previous period has no data. */
export function periodChange(current: number | null | undefined, previous: number | null | undefined) {
  if (current == null || previous == null || previous <= 0) return null;
  return Math.round((current - previous) / previous * 100);
}
export type TodoCounts = { unreplied: number; quotes: number; photos: number; info: number };
export function todoCounts(t: { reviews: { replied: boolean }[]; quotes: { status: string }[]; mediaState: string; photoCount: number; checklist: { done: boolean }[] }): TodoCounts {
  return { unreplied: t.reviews.filter(r => !r.replied).length, quotes: t.quotes.filter(q => q.status === "requested").length,
    photos: t.mediaState === "approved" ? 0 : t.photoCount, info: t.checklist.filter(c => !c.done).length };
}
/** Next unfinished items first, capped for the compact merchant card. */
export function nextUnfinished<T extends { done: boolean }>(items: T[], limit = 3) { return items.filter(i => !i.done).slice(0, limit); }
