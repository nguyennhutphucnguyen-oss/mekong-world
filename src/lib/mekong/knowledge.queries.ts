import { queryOptions } from "@tanstack/react-query";
import { getCountryGuide, getNearbyReferences } from "./knowledge.functions";
import { KNOWLEDGE_REVISION } from "./knowledge-quality";
type GuideResult = { guide: import("./knowledge").CountryGuide | null; error: string | null };
/** Same query for guests and members; a pending translation is re-checked a few times, then the original stays. */
export const countryGuideQuery = (country: string, language: import("./languages").TranslationLanguage = "en", section: import("./knowledge").GuideSection | "care" = "overview", basic = false) => queryOptions({
  queryKey: ["country-guide", KNOWLEDGE_REVISION, country, language, section, basic],
  queryFn: (): Promise<GuideResult> => getCountryGuide({ data: { country, language, section, basic } }),
  staleTime: 3600_000, retry: false,
  refetchInterval: q => q.state.data?.guide?.translation_status === "unavailable" && q.state.dataUpdateCount < 8 ? 20_000 : false,
});
export const nearbyReferencesQuery = (p: { latitude: number; longitude: number } | null, language: string, radius: 10 | 25 = 10) => queryOptions({ queryKey: ["nearby-references", p ? [Math.round(p.latitude * 100) / 100, Math.round(p.longitude * 100) / 100] : null, language, radius], queryFn: () => p ? getNearbyReferences({ data: { latitude: p.latitude, longitude: p.longitude, radius, language } }) : Promise.resolve({ rows: [], error: null }), enabled: !!p, staleTime: 3600_000 });
