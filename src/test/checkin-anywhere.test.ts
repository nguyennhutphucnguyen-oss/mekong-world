import { describe, expect, it } from "vitest";
import { checkinFields } from "@/lib/mekong/checkin";
import { simpleMomentSchema } from "@/lib/mekong/simple-moment";
import { COUNTRY_CODES } from "@/lib/mekong/countries";
const base = { id: null, revision: 0, path: "u/x.jpg", type: "image", language: "vi", provenance: { source: "original", rights_confirmed: true, credit: "", source_url: "", license: "", province: "", locality: "" } };
describe("check-in anywhere", () => {
  it("manual Kyoto check-in while the device is in Vietnam publishes normally", () => {
    const ci = checkinFields({ level: "local", name: "Kyoto", city: "Kyoto", country: "JP", placeId: null });
    // Device GPS (Vietnam) is not attached to a manual pick, and nothing compares it.
    const parsed = simpleMomentSchema.parse({ ...base, ...ci, location: null });
    expect(parsed).toMatchObject({ country: "JP", visibility: "public", is_draft: false, locality: "Kyoto" });
  });
  it("country-only accepts any of the 249 countries", () => {
    expect(COUNTRY_CODES).toHaveLength(249);
    for (const code of COUNTRY_CODES) expect(simpleMomentSchema.safeParse({ ...base, ...checkinFields({ level: "country", name: "", city: "", country: code, placeId: null }) }).success).toBe(true);
  });
});
