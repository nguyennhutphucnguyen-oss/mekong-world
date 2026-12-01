import { createHash } from "node:crypto";
import { streamChatCompletion, GatewayError } from "@lovable.dev/ai-gateway";
import { AI_DAILY_LIMIT, normalizedDesignKey, parsePlanText, tripLength, type AiPlan, type DesignInput } from "./journey-ai";
import { customerCurrency } from "./pricing";
import { countryName } from "./countries";

export const JOURNEY_AI_MODEL = "google/gemini-3.8-flash" as const;
const CACHE_DAYS = 7;

export type DesignResult = { plan: AiPlan; cached: boolean } | { plan: null; error: "limit" | "unavailable" };
export type JourneyDeps = {
  cacheGet(hash: string): Promise<AiPlan | null>;
  cachePut(hash: string, plan: AiPlan): Promise<void>;
  reserve(unlimited: boolean): Promise<boolean>;
  release(): Promise<void>;
  isFounder(): Promise<boolean>;
  context(input: DesignInput): Promise<{ facts: { capital: string | null; currencies: string[]; languages: string[] }; places: string[] }>;
  callModel(system: string, user: string): Promise<string>;
};

export function designHash(input: DesignInput) { return createHash("sha256").update(normalizedDesignKey(input)).digest("hex"); }

export function buildPrompt(input: DesignInput, ctx: Awaited<ReturnType<JourneyDeps["context"]>>) {
  const { days, nights } = tripLength(input.start_date, input.end_date);
  const currency = customerCurrency(input.origin) ?? "USD";
  const lang = input.language === "vi" ? "Vietnamese" : "English";
  const system = `You are a concise travel planner. Reply with ONLY one JSON object, all text in ${lang}, shape:
{"title":str,"summary":str(1-2 sentences),"days":[{"day":int,"date":"YYYY-MM-DD","theme":str,"items":[{"time":"morning"|"afternoon"|"evening","name":str,"description":str<=100 chars,"place_name":str|null,"transport":str|null,"est_cost_per_person":number|null}]}],"costs":{"currency":"${currency}","per_person":{"flights":n,"accommodation":n,"food":n,"transport":n,"tickets":n,"other":n},"total_per_person":n,"total_group":n,"notes":str},"getting_there":{"options":[{"mode":"flight"|"train"|"bus"|"ferry"|"car","route":str (e.g. \"TP.HCM -> Doha -> Praha\"),"duration":str,"transfers":int,"est_cost_per_person":n,"note":str<=80 chars}],"recommended":{"index":int,"reason":str<=120 chars},"local_transport":str<=160 chars},"prepare":{"visa":str,"weather":str,"packing":[str max 5],"money":str,"culture_tips":[str max 5],"safety":[str max 5]}}
Rules: getting_there has 2-4 realistic options from origin to destination sorted cheapest to most expensive (flight is the only option when overland/sea travel is not realistic, then give 2-3 flight routings), recommended.index fits the travel style, costs.per_person.flights equals the recommended option cost, local_transport is one short tip for moving around inside the destination; one entry per trip day with its real date; max 3 items/day, realistic pace; prefer the provided real place names and never invent specific venues; respect style and interests; costs are rough reference estimates in ${currency} (numbers only, no exact prices); visa stays general and must tell the traveller to check the official embassy/immigration website; no official rules or fees stated as fact.`;
  const user = JSON.stringify({ destination: countryName(input.destination, "en"), origin: countryName(input.origin, "en"), start: input.start_date, end: input.end_date, days, nights,
    travelers: input.travelers, style: input.style, interests: input.interests, facts: ctx.facts, real_places: ctx.places.slice(0, 15) });
  return { system, user, currency };
}

/** One AI call per uncached design, at most one retry on invalid JSON; daily limit reserved before the call and released on failure. */
export async function designJourney(input: DesignInput, deps: JourneyDeps): Promise<DesignResult> {
  const hash = designHash(input);
  const hit = await deps.cacheGet(hash);
  if (hit) return { plan: hit, cached: true };
  const unlimited = await deps.isFounder();
  if (!(await deps.reserve(unlimited))) return { plan: null, error: "limit" };
  try {
    const { system, user, currency } = buildPrompt(input, await deps.context(input));
    let plan: AiPlan | null = null;
    for (let attempt = 0; attempt < 2 && !plan; attempt++) {
      const text = await deps.callModel(system, user);
      try { plan = parsePlanText(text); } catch { plan = null; }
    }
    if (!plan) throw new Error("invalid_output");
    plan = { ...plan, costs: { ...plan.costs, currency } };
    await deps.cachePut(hash, plan);
    return { plan, cached: false };
  } catch (error) {
    console.warn("Journey AI unavailable", error instanceof GatewayError ? { code: error.code, outcome: error.outcome, ids: error.ids } : { code: "invalid_or_failed" });
    await deps.release();
    return { plan: null, error: "unavailable" };
  }
}

export async function gatewayCall(system: string, user: string) {
  const stream = await streamChatCompletion({
    model: JOURNEY_AI_MODEL, max_tokens: 7000, response_format: { type: "json_object" },
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
  });
  let text = "";
  for await (const chunk of stream) for (const c of chunk.choices ?? []) text += c.delta?.content ?? "";
  return text;
}

export async function liveDeps(userId: string, userClient: { rpc(fn: "is_founder"): PromiseLike<{ data: unknown; error: unknown }> }): Promise<JourneyDeps> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { aiPlanSchema } = await import("./journey-ai");
  return {
    async cacheGet(hash) {
      const r = await db.from("journey_ai_cache").select("plan").eq("input_hash", hash).gt("expires_at", new Date().toISOString()).maybeSingle();
      const p = aiPlanSchema.safeParse(r.data?.plan); return p.success ? p.data : null;
    },
    async cachePut(hash, plan) {
      await db.from("journey_ai_cache").upsert({ input_hash: hash, plan, created_at: new Date().toISOString(), expires_at: new Date(Date.now() + CACHE_DAYS * 86400000).toISOString() });
    },
    async reserve(unlimited) { const r = await db.rpc("reserve_journey_ai_design", { _user: userId, _limit: unlimited ? null : AI_DAILY_LIMIT } as never); return !r.error && r.data === true; },
    async release() { await db.rpc("release_journey_ai_design", { _user: userId }); },
    async isFounder() { const r = await userClient.rpc("is_founder"); return !r.error && r.data === true; },
    async context(input) {
      let facts = { capital: null as string | null, currencies: [] as string[], languages: [] as string[] }, names: string[] = [];
      try {
        const { countryGuide } = await import("./knowledge.server");
        const { sceneryRecords } = await import("./knowledge-quality");
        const g = await countryGuide(input.destination, true, true, "en");
        facts = { capital: g.facts.capital, currencies: g.facts.currencies.slice(0, 3), languages: g.facts.languages.slice(0, 4) };
        names = [...sceneryRecords(g.attractions, g.heritage).map(a => a.name), ...g.heritage.map(h => h.name)];
      } catch { /* Facts are optional context. */ }
      const p = await db.from("places").select("name").eq("country_code", input.destination).eq("is_published", true).eq("is_demo", false).is("deleted_at", null).limit(8);
      const all = [...(p.data ?? []).map(r => r.name as string), ...names].filter(Boolean);
      return { facts, places: [...new Set(all)].slice(0, 15) };
    },
    callModel: gatewayCall,
  };
}
