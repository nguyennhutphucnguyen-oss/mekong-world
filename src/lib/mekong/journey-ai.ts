import { z } from "zod";
import { COUNTRY_CODES } from "./countries";
import type { Journey, JourneyActivity } from "./journey";

export const AI_STYLES = ["budget", "comfort", "luxury"] as const;
export const AI_INTERESTS = ["nature", "explore", "heritage", "food", "shopping", "relax", "photography", "adventure"] as const;
export const AI_DAILY_LIMIT = 5;
export const AI_MAX_DAYS = 30;
const iso2 = z.string().refine(c => COUNTRY_CODES.includes(c), "Choose a country");
const DAY = 86400000;
export function todayIso(now = Date.now()) { return new Date(now).toISOString().slice(0, 10); }
/** Inclusive day count and nights between two ISO dates. */
export function tripLength(start: string, end: string) {
  const days = Math.round((Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / DAY) + 1;
  return { days, nights: Math.max(0, days - 1) };
}
export const baseInputSchema = z.object({
  destination: iso2, origin: iso2, start_date: z.iso.date(), end_date: z.iso.date(),
  travelers: z.number().int().min(1).max(20), style: z.enum(AI_STYLES),
  interests: z.array(z.enum(AI_INTERESTS)).min(1).max(8), language: z.enum(["vi", "en"]),
});
export const designInputSchema = baseInputSchema.superRefine((v, ctx) => {
  if (v.start_date < todayIso(Date.now() - DAY)) ctx.addIssue({ code: "custom", message: "Start date cannot be in the past" });
  if (v.end_date < v.start_date) ctx.addIssue({ code: "custom", message: "End date must not precede start date" });
  else if (tripLength(v.start_date, v.end_date).days > AI_MAX_DAYS) ctx.addIssue({ code: "custom", message: "Trips are limited to 30 days" });
});
export type DesignInput = z.infer<typeof designInputSchema>;
/** Departure default: current GPS country, then request-IP country, then last saved choice, then Vietnam; never the first list item. */
export function pickOrigin(o: { gps?: string | null; ip?: string | null; saved?: string | null }) {
  return [o.gps, o.ip, o.saved].find((c): c is string => !!c && COUNTRY_CODES.includes(c)) ?? "VN";
}
/** Stable cache key: interests sorted and de-duplicated so order does not cost an extra AI call. */
export function normalizedDesignKey(i: DesignInput) {
  return JSON.stringify(["v2", i.destination, i.origin, i.start_date, i.end_date, i.travelers, i.style, [...new Set(i.interests)].sort(), i.language]);
}
export const TRANSPORT_MODES = ["flight", "train", "bus", "ferry", "car"] as const;
const s = (n: number) => z.string().trim().max(n);
const cost = z.number().min(0).max(1e9);
export const aiPlanSchema = z.object({
  title: s(120).min(1), summary: s(400),
  days: z.array(z.object({ day: z.number().int().min(1).max(31), date: z.iso.date(), theme: s(120),
    items: z.array(z.object({ time: z.enum(["morning", "afternoon", "evening"]), name: s(150).min(1), description: s(200),
      place_name: s(150).nullish(), transport: s(80).nullish(), est_cost_per_person: cost.nullish() })).max(3) })).min(1).max(31),
  costs: z.object({ currency: z.string().regex(/^[A-Z]{3}$/),
    per_person: z.object({ flights: cost, accommodation: cost, food: cost, transport: cost, tickets: cost, other: cost }),
    total_per_person: cost, total_group: cost, notes: s(500) }),
  getting_there: z.object({
    options: z.array(z.object({ mode: z.enum(TRANSPORT_MODES), route: s(160).min(1), duration: s(60), transfers: z.number().int().min(0).max(6), est_cost_per_person: cost, note: s(200).default("") })).min(1).max(4),
    recommended: z.object({ index: z.number().int().min(0).max(3), reason: s(200) }),
    local_transport: s(300).default(""),
  }).nullish(),
  prepare: z.object({ visa: s(600), weather: s(400), packing: z.array(s(120)).max(20), money: s(400), culture_tips: z.array(s(200)).max(10), safety: z.array(s(200)).max(10) }),
});
export type AiPlan = z.infer<typeof aiPlanSchema>;
/** What a saved trip keeps so the result screen can be reopened. */
export const storedAiPlanSchema = z.object({ plan: aiPlanSchema, input: baseInputSchema });
export type StoredAiPlan = z.infer<typeof storedAiPlanSchema>;
/** Takes the JSON between the first "{" and the last "}" so fences or stray prose never break parsing. */
export function parsePlanText(text: string): AiPlan { const a = text.indexOf("{"), b = text.lastIndexOf("}"); if (a < 0 || b <= a) throw new Error("no_json"); return normalizeGettingThere(aiPlanSchema.parse(JSON.parse(text.slice(a, b + 1)))); }
/** Options always run cheapest -> most expensive; the recommended index follows its option. */
export function normalizeGettingThere(plan: AiPlan): AiPlan {
  const g = plan.getting_there; if (!g) return plan;
  const picked = g.options[Math.min(g.recommended.index, g.options.length - 1)];
  const options = [...g.options].sort((x, y) => x.est_cost_per_person - y.est_cost_per_person);
  return { ...plan, getting_there: { ...g, options, recommended: { ...g.recommended, index: picked ? options.indexOf(picked) : 0 } } };
}
/** Totals with the chosen getting-there option replacing the flights estimate; older plans without options keep flights. */
export function planTotals(plan: AiPlan, travelers: number, chosen = plan.getting_there?.recommended.index ?? 0) {
  const p = plan.costs.per_person, option = plan.getting_there?.options[chosen] ?? plan.getting_there?.options[0];
  const travel = option ? option.est_cost_per_person : p.flights;
  const perPerson = travel + p.accommodation + p.food + p.transport + p.tickets + p.other;
  return { travel, perPerson, group: perPerson * travelers };
}
const JOURNEY_INTERESTS: Partial<Record<(typeof AI_INTERESTS)[number], Journey["interests"][number]>> = { nature: "nature", heritage: "heritage", food: "food", relax: "relax", explore: "culture" };
/** Maps an AI plan onto the existing editable trip: one custom activity per suggested item. */
export function planToJourney(plan: AiPlan, input: DesignInput, uuid: () => string = () => crypto.randomUUID()): Journey {
  const kind = input.interests[0] ?? "explore";
  const activities: JourneyActivity[] = plan.days.flatMap(d => d.items.map(it => ({
    ref_id: `custom-${uuid()}`, name: it.name, kind, date: d.date < input.start_date || d.date > input.end_date ? input.start_date : d.date,
    estimated_cost: it.est_cost_per_person ?? null, currency_code: plan.costs.currency, note: it.description.slice(0, 500), source_url: "", latitude: null, longitude: null,
  })));
  return { id: null, revision: 0, title: plan.title.slice(0, 120), start_date: input.start_date, end_date: input.end_date, travelers: input.travelers,
    budget: planTotals(plan, input.travelers).group, currency_code: plan.costs.currency, stops: [],
    interests: [...new Set(input.interests.flatMap(i => JOURNEY_INTERESTS[i] ?? []))], nationality: input.origin, destination_country: input.destination,
    activities: activities.slice(0, 150), ai_plan: { plan, input } };
}
