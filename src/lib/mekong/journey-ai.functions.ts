import { createServerFn } from "@tanstack/react-start";
import { requireActiveAccount } from "./account-middleware";
import { designInputSchema } from "./journey-ai";

export const designJourney = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => designInputSchema.parse(i)).handler(async ({ data, context }) => {
  const { designJourney: run, liveDeps } = await import("./journey-ai.server");
  return run(data, await liveDeps(context.userId, context.supabase));
});
