import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";

const period = z.object({ days: z.union([z.literal(1), z.literal(7), z.literal(30)]) });
type Section = "overview" | "users" | "content" | "business" | "travel" | "system";
const rpcName = { overview: "founder_analytics_overview", users: "founder_analytics_users", content: "founder_analytics_content", business: "founder_analytics_business", travel: "founder_analytics_travel", system: "founder_analytics_system" } as const;

/** Founder-only aggregate analytics; the database refuses every other caller. */
export const getFounderAnalytics = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ section: z.enum(["overview", "users", "content", "business", "travel", "system"]), days: period.shape.days }).parse(i))
  .handler(async ({ data, context }) => {
    const s: Section = data.section, name = rpcName[s];
    const r = s === "business" || s === "travel" || s === "system" ? await context.supabase.rpc(name) : await context.supabase.rpc(name, { _days: data.days });
    if (r.error) throw new Error(r.error.code === "42501" ? "Founder permission required" : "Analytics unavailable");
    return { json: JSON.stringify(r.data ?? {}) };
  });

export const searchFounderUsers = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ q: z.string().trim().min(2).max(60) }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("founder_user_search", { _q: data.q });
    if (r.error) throw new Error("Founder permission required");
    return (r.data ?? []) as { id: string; username: string; handle: string | null; country: string | null }[];
  });

export const getFounderUserDetail = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ id: z.uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("founder_user_detail", { _user: data.id });
    if (r.error) throw new Error("Founder permission required");
    return { json: JSON.stringify(r.data ?? {}) };
  });

export const setFounderAiBudget = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ budget: z.number().min(0).max(1e9).nullable(), cost: z.number().min(0).max(1e6) }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("founder_set_ai_budget", { _budget: data.budget as number, _cost: data.cost });
    if (r.error) throw new Error("Founder permission required");
    return true;
  });
