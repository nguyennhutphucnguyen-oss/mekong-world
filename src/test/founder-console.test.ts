import { describe, it, expect } from "vitest";
import { kpiChange, returningRate, budgetState } from "@/lib/mekong/founder-console";
describe("founder console", () => {
  it("KPI change vs previous period", () => { expect(kpiChange([15, 10])).toBe(50); expect(kpiChange([5, 10])).toBe(-50); expect(kpiChange([5, 0])).toBeNull(); });
  it("returning rate", () => { expect(returningRate(10, 4)).toBe(40); expect(returningRate(0, 0)).toBeNull(); });
  it("budget warns at 80%", () => { expect(budgetState(16, 0.05, 1).warn).toBe(true); expect(budgetState(15, 0.05, 1).warn).toBe(false); expect(budgetState(15, 0.05, null).pct).toBeNull(); });
});
