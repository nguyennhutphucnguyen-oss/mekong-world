import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireFounder } from "./account-middleware";
import { badgeSchema, ranksSchema } from "./passport";
const reason = z.string().trim().min(10).max(1000);
export const saveRanks = createServerFn({ method: "POST" })
  .middleware([requireFounder])
  .inputValidator((i) => z.object({ ranks: ranksSchema, reason }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("configure_passport_ranks", { _ranks: data.ranks, _reason: data.reason });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
export const saveBadge = createServerFn({ method: "POST" })
  .middleware([requireFounder])
  .inputValidator((i) => z.object({ badge: badgeSchema, reason }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("configure_passport_badge", { _badge: data.badge, _reason: data.reason });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
export const awardBadge = createServerFn({ method: "POST" })
  .middleware([requireFounder])
  .inputValidator((i) => z.object({ user_id: z.uuid(), badge: badgeSchema.shape.id, revoke: z.boolean(), reason }).parse(i))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("award_passport_badge", { _user: data.user_id, _badge: data.badge, _revoke: data.revoke, _reason: data.reason });
    if (r.error) throw new Error(r.error.message);
    return true;
  });