import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
describe("permanent owner removals", () => {
  it("does not restore retired Home controls, copy, or country-cover badge/link code", () => {
    for (const path of ["home-destination-picker.tsx", "live-weather-chip.tsx", "use-cover-rotation.ts"]) expect(existsSync(`src/components/mekong/${path}`)).toBe(false);
    const home = ["src/routes/index.tsx", "src/components/mekong/home-hero.tsx"].map(p => readFileSync(p, "utf8")).join("\n");
    expect(home).not.toMatch(/HomeDestinationPicker|LiveWeatherChip|hero-title|adaptive-tagline|home-shortcut|GPS hiện tại|Nguồn thời tiết|249 quốc gia & vùng lãnh thổ/);
    const dictionary = readFileSync("src/lib/mekong/ui-copy.ts", "utf8");
    expect(dictionary).not.toMatch(/"u_(6c32da5bbb|6f7976d582|d9926a9964|f4773263ae)"/);
    const country = readFileSync("src/components/mekong/country-guide.tsx", "utf8");
    expect(country).not.toMatch(/GlobalCoverBadge|GlobalCoverLink/);
    const styles = readFileSync("src/styles.css", "utf8");
    expect(styles).not.toMatch(/\.hero-title|\.adaptive-tagline|\.home-shortcut|\.home-location-toolbar|\.live-weather-chip|\.adaptive-weather-effect/);
  });
});