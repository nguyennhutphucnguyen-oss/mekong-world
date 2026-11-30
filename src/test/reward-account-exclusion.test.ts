import { describe, it, expect, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireRewardRecipient } from "@/lib/mekong/reward-access.server";
function client(eligible: boolean, error: object | null = null) {
  const rpc = vi.fn().mockResolvedValue({ data: eligible, error });
  return { db: { rpc } as unknown as SupabaseClient<Database>, rpc };
}
describe("Server reward account exclusion", () => {
  it("refuses Founder reward requests", async () => { await expect(requireRewardRecipient(client(false).db)).rejects.toThrow("cannot receive rewards"); });
  it("refuses business posting/share approvals for the recipient, not the reviewer", async () => {
    const { db, rpc } = client(false);
    await expect(requireRewardRecipient(db, "business-owner")).rejects.toThrow("cannot receive rewards");
    expect(rpc).toHaveBeenCalledWith("reward_recipient_eligible", { _user: "business-owner" });
  });
  it("keeps ordinary members eligible without consulting editable profile metadata", async () => {
    const { db, rpc } = client(true); await expect(requireRewardRecipient(db)).resolves.toBeUndefined();
    expect(rpc).toHaveBeenCalledWith("my_reward_eligibility");
  });
  it("fails closed if account eligibility cannot be verified", async () => { await expect(requireRewardRecipient(client(true, { message: "Unavailable" }).db)).rejects.toThrow(); });
});