import { describe, it, expect } from "vitest";
import { businessChecklist, checklistPercent, ownerCanEdit, periodChange, todoCounts } from "@/lib/mekong/business-hub";
const base = { name: "Cafe", description: "x", cover: true, photos: 3, located: true, hours: "7-22", pricedItems: 1, contact: "090", links: 0, piDeclared: true };
describe("merchant centre", () => {
  it("pending owner/contributor can edit; verified only owner", () => {
    expect(ownerCanEdit("pending", false, true)).toBe(true);
    expect(ownerCanEdit("verified", false, true)).toBe(false);
    expect(ownerCanEdit("verified", true, false)).toBe(true);
  });
  it("checklist", () => {
    expect(checklistPercent(businessChecklist(base))).toBe(100);
    const c = businessChecklist({ ...base, photos: 2, hours: null });
    expect(c.filter(i => !i.done).map(i => i.key)).toEqual(["photos", "hours"]);
  });
  it("to-do counts", () => {
    const t = todoCounts({ reviews: [{ replied: false }, { replied: true }], quotes: [{ status: "requested" }, { status: "quoted" }], mediaState: "review", photoCount: 4, checklist: businessChecklist({ ...base, hours: null }) });
    expect(t).toEqual({ unreplied: 1, quotes: 1, photos: 4, info: 1 });
  });
  it("period change hidden without previous data", () => {
    expect(periodChange(10, 0)).toBeNull(); expect(periodChange(null, 5)).toBeNull(); expect(periodChange(15, 10)).toBe(50);
  });
});
