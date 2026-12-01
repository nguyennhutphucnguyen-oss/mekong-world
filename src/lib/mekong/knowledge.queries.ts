import { queryOptions } from "@tanstack/react-query";
import { getCountryGuide, getCountryLandmarks, getNearbyReferences } from "./knowledge.functions";
import { KNOWLEDGE_REVISION } from "./knowledge-quality";
type GuideResult = { guide: import("./knowledge").CountryGuide | null; error: string | null };
/** Same query for guests and members; a pending translation is re-checked a few times, then the original stays. */
export const countryGuideQuery = (country: string, language: import("./languages").TranslationLanguage = "en", section: import("./knowledge").GuideSection | "care" = "overview", basic = false, compact = false) => queryOptions({
  queryKey: ["country-guide", KNOWLEDGE_REVISION, country, language, section, basic, compact],
  queryFn: (): Promise<GuideResult> => getCountryGuide({ data: { country, language, section, basic, compact } }),
  staleTime: 3600_000, retry: false,
  refetchInterval: q => !compact && q.state.data?.guide?.translation_status === "unavailable" && q.state.dataUpdateCount < 8 ? 20_000 : false,
});
export const nearbyReferencesQuery = (p: { latitude: number; longitude: number } | null, language: string, radius: 10 | 25 = 10) => queryOptions({ queryKey: ["nearby-references", p ? [Math.round(p.latitude * 100) / 100, Math.round(p.longitude * 100) / 100] : null, language, radius], queryFn: () => p ? getNearbyReferences({ data: { latitude: p.latitude, longitude: p.longitude, radius, language } }) : Promise.resolve({ rows: [], error: null }), enabled: !!p, staleTime: 3600_000 });
export const countryLandmarksQuery = (codes: string[], language: import("./languages").TranslationLanguage = "en") => queryOptions({
  queryKey: ["country-landmarks", language, codes.length > 20 ? `all:${codes.length}` : codes.join(",")],
  queryFn: () => getCountryLandmarks({ data: { codes, language } }), staleTime: 6 * 3600_000, retry: false, enabled: codes.length > 0,
});
