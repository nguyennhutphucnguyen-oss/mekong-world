// @vitest-environment node
import { expect, it } from "vitest";
import { STARTUP_GZIP_BUDGET, startupBundleSummary } from "../../build/bundle-budget";
it("deduplicates startup dependencies and excludes unopened dynamic tools", () => {
  const result = startupBundleSummary([
    { fileName: "entry.js", code: "entry", imports: ["shared.js"], isEntry: true },
    { fileName: "home.js", code: "home", imports: ["shared.js"], isEntry: false, facadeModuleId: "/src/routes/index.tsx?tsr-split=component" },
    { fileName: "shared.js", code: "shared", imports: [], isEntry: false },
    { fileName: "admin.js", code: "admin", imports: [], isEntry: false },
  ]);
  expect(result.homeIdentified).toBe(true);
  expect(result.chunks.filter(row => row.startup).map(row => row.fileName)).toEqual(["entry.js", "home.js", "shared.js"]);
  expect(STARTUP_GZIP_BUDGET).toBe(204800);
});
it("does not pretend Home was measured when the emitted graph cannot identify it", () => {
  expect(startupBundleSummary([{ fileName: "entry.js", code: "entry", imports: [], isEntry: true }]).homeIdentified).toBe(false);
});