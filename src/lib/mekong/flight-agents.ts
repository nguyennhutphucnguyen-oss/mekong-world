import { z } from "zod";
import { COUNTRY_CODES } from "./countries";

export const FLIGHT_AGENT_CATEGORY = "flight-agents";
export const WORLDWIDE = "WW";
const iso = z.string().refine(c => COUNTRY_CODES.includes(c), "Unknown country");
export const flightAgentProfileSchema = z.object({
  place_id: z.uuid(),
  departure_countries: z.array(iso).min(1).max(250),
  destinations: z.array(z.union([iso, z.literal(WORLDWIDE)])).min(1).max(250),
  airlines: z.array(z.string().trim().min(1).max(60)).max(10),
  accepts_pi: z.boolean(),
});
export type FlightAgentProfile = z.infer<typeof flightAgentProfileSchema>;
export type AgentCandidate = { place_id: string; departure_countries: string[]; destinations: string[]; accepts_pi: boolean; rating: number | null; rating_count: number; updated_at: string };
/** Only Pi-accepting agents serving the origin and the destination (or worldwide) qualify. */
export function agentServes(a: Pick<AgentCandidate, "departure_countries" | "destinations" | "accepts_pi">, origin: string, destination: string) {
  return a.accepts_pi && a.departure_countries.includes(origin) && (a.destinations.includes(WORLDWIDE) || a.destinations.includes(destination));
}
/** Up to five, ranked by reliable rating (weighted by count) then most recent activity. */
export function matchAgents<T extends AgentCandidate>(agents: T[], origin: string, destination: string, limit = 5): T[] {
  const score = (a: AgentCandidate) => (a.rating ?? 0) * Math.min(1, a.rating_count / 5);
  return agents.filter(a => agentServes(a, origin, destination))
    .sort((a, b) => score(b) - score(a) || Date.parse(b.updated_at) - Date.parse(a.updated_at)).slice(0, limit);
}
export const quoteRequestSchema = z.object({ agent: z.uuid(), origin: iso, destination: iso, start_date: z.iso.date(), end_date: z.iso.date(), travelers: z.number().int().min(1).max(20), option: z.string().max(300) });
export const quoteReplySchema = z.object({ id: z.uuid(), pi: z.number().positive().max(1e7), fiat: z.number().positive().max(1e12).nullable(), currency: z.string().regex(/^[A-Z]{3}$/).nullable(), valid_until: z.iso.datetime({ offset: true }), note: z.string().max(500) });
