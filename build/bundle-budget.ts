import { gzipSync } from "node:zlib";
import type { Plugin } from "vite";

export const STARTUP_GZIP_BUDGET = 200 * 1024;
type Chunk = { fileName: string; code: string; imports: string[]; isEntry: boolean; facadeModuleId?: string | null };
export function startupBundleSummary(chunks: Chunk[]) {
  const byName = new Map(chunks.map(chunk => [chunk.fileName, chunk]));
  const included = new Set<string>();
  function visit(fileName: string) {
    if (included.has(fileName)) return;
    const chunk = byName.get(fileName); if (!chunk) return;
    included.add(fileName); chunk.imports.forEach(visit);
  }
  const home = chunks.filter(chunk => chunk.facadeModuleId?.replaceAll("\\", "/").includes("/routes/index.tsx"));
  [...chunks.filter(chunk => chunk.isEntry), ...home].forEach(chunk => visit(chunk.fileName));
  const rows = chunks.map(chunk => ({ fileName: chunk.fileName, rawBytes: Buffer.byteLength(chunk.code), gzipBytes: gzipSync(chunk.code).byteLength, startup: included.has(chunk.fileName) }));
  const gzipBytes = rows.filter(row => row.startup).reduce((total, row) => total + row.gzipBytes, 0);
  return { gzipBytes, budgetBytes: STARTUP_GZIP_BUDGET, overBudget: gzipBytes > STARTUP_GZIP_BUDGET, homeIdentified: home.length > 0, chunks: rows };
}
export function bundleBudget(): Plugin {
  return {
    name: "mekong-client-bundle-budget", apply: "build",
    applyToEnvironment: environment => environment.name === "client",
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter(output => output.type === "chunk");
      const summary = startupBundleSummary(chunks);
      this.emitFile({ type: "asset", fileName: "bundle-report.json", source: JSON.stringify(summary, null, 2) });
      if (summary.overBudget) this.warn(`Startup gzip JS ${summary.gzipBytes} bytes exceeds budget ${summary.budgetBytes}. Home identified: ${summary.homeIdentified}. See bundle-report.json.`);
    },
  };
}