import { z } from "zod";
export const CLIMATE_MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"] as const;
export const climateSchema = z.object({ period: z.string().min(10), version: z.string().min(1), months: z.array(z.object({ month: z.string(), temperature: z.number().min(-100).max(70), rain_mm_day: z.number().min(0).max(1000) })).length(12) });
export function normalizeClimate(raw: unknown) {
  const r = z.object({ header: z.object({ range: z.string(), api: z.object({ version: z.string() }) }), properties: z.object({ parameter: z.object({ T2M: z.record(z.string(), z.number()), PRECTOTCORR: z.record(z.string(), z.number()) }) }), parameters: z.object({ T2M: z.object({ units: z.literal("C") }), PRECTOTCORR: z.object({ units: z.literal("mm/day") }) }) }).parse(raw);
  return climateSchema.parse({ period: r.header.range, version: r.header.api.version, months: CLIMATE_MONTHS.map(month => ({ month, temperature: r.properties.parameter.T2M[month], rain_mm_day: r.properties.parameter.PRECTOTCORR[month] })) });
}