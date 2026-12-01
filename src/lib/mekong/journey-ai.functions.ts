import { createServerFn } from "@tanstack/react-start";
import { requireActiveAccount } from "./account-middleware";
import { designInputSchema } from "./journey-ai";

export const designJourney = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => designInputSchema.parse(i)).handler(async ({ data, context }) => {
  const { designJourney: run, liveDeps } = await import("./journey-ai.server");
  return run(data, await liveDeps(context.userId, context.supabase));
});

/** Coarse country from the hosting edge's request header (no paid lookup, nothing stored); null when unknown. */
export const requestCountry = createServerFn({ method: "GET" }).handler(async () => {
  const { getRequestHeader } = await import("@tanstack/react-start/server");
  const { COUNTRY_CODES } = await import("./countries");
  const raw = (getRequestHeader("cf-ipcountry") ?? "").toUpperCase();
  return { country: COUNTRY_CODES.includes(raw) ? raw : null };
});
