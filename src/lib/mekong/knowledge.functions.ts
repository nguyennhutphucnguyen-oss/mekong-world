import { requireActiveAccount } from "./account-middleware";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { languageSchema } from "./languages";
import { GUIDE_SECTIONS } from "./knowledge";
import { COUNTRY_CODES } from "./countries";
const country = z.string().regex(/^[A-Z]{2}$/).refine(c => COUNTRY_CODES.includes(c), "Unknown country");
/** Public, read-only sourced knowledge; coordinates are only rounded browsing points, never stored per user. */
export const getCountryGuide = createServerFn({ method: "GET" }).inputValidator(i => z.object({ country, language: languageSchema.default("en"), section: z.enum(GUIDE_SECTIONS).default("overview"), basic: z.boolean().default(false) }).parse(i)).handler(async ({ data }) => {
  const { countryGuide, localizedGuide } = await import("./knowledge.server");
  try { return { guide: await (data.basic ? countryGuide(data.country, true) : localizedGuide(data.country, data.language, data.section, false)), error: null }; } catch { return { guide: null, error: "Guide sources are unavailable right now" }; }
});
export const getNearbyReferences = createServerFn({ method: "GET" }).inputValidator(i => z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), radius: z.union([z.literal(10), z.literal(25)]).default(10), language: z.string().max(10).default("en") }).parse(i)).handler(async ({ data }) => {
  const { nearbyReferences } = await import("./knowledge.server");
  try { return { rows: await nearbyReferences(Math.round(data.latitude * 100) / 100, Math.round(data.longitude * 100) / 100, data.radius, data.language), error: null }; } catch { return { rows: [], error: "Reference places are unavailable right now" }; }
});

export const getTranslatedCountryGuide = createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(i => z.object({country, language: languageSchema, section: z.enum(GUIDE_SECTIONS)}).parse(i)).handler(async ({data}) => {
  const {localizedGuide} = await import("./knowledge.server");
  try { return {guide:await localizedGuide(data.country,data.language,data.section),error:null}; } catch { return {guide:null,error:"Translation unavailable; original unchanged"}; }
});
