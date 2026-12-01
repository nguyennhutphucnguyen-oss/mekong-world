import { z } from "zod";
/** Client-safe Pi Testnet payment rules. Amounts always come from our stored order, never the browser. */
export const PI_API_BASE = "https://api.minepi.com/v2";
export const TIP_AMOUNTS = [0.1, 0.5, 1] as const;
export const piPaymentSchema = z.object({
  identifier: z.string().min(1).max(120),
  user_uid: z.string().min(1).max(200),
  amount: z.number().finite().positive(),
  memo: z.string().max(200).optional(),
  metadata: z.object({ order_id: z.string().optional() }).passthrough().nullable().optional(),
  network: z.string().max(40).optional(),
  status: z.object({ developer_approved: z.boolean(), transaction_verified: z.boolean(), developer_completed: z.boolean(), cancelled: z.boolean(), user_cancelled: z.boolean() }),
  transaction: z.object({ txid: z.string().max(200), verified: z.boolean().optional() }).nullable().optional(),
});
export type PiPayment = z.infer<typeof piPaymentSchema>;
export type PiOrder = { id: string; amount_pi: number; status: string; payment_id: string | null; quote_expires_at: string };
/** Reasons a Pi payment must not be approved or completed for this order and payer. */
export function paymentProblems(p: PiPayment, order: PiOrder, payerUid: string, now = Date.now()): string[] {
  const out: string[] = [];
  if (p.user_uid !== payerUid) out.push("payer");
  if (Math.abs(p.amount - Number(order.amount_pi)) > 1e-7) out.push("amount");
  if (p.metadata?.order_id !== order.id) out.push("metadata");
  if (p.network && !/testnet/i.test(p.network)) out.push("network");
  if (p.status.cancelled || p.status.user_cancelled) out.push("cancelled");
  if (order.payment_id && order.payment_id !== p.identifier) out.push("payment");
  if (order.status === "created" && Date.parse(order.quote_expires_at) < now) out.push("expired");
  return out;
}
/** Completion additionally needs the blockchain transaction the client reported to match Pi's record. */
export function completionProblems(p: PiPayment, order: PiOrder, payerUid: string, txid: string, now = Date.now()) {
  const out = paymentProblems(p, { ...order, status: order.status === "created" ? "approved" : order.status }, payerUid, now);
  if (!p.status.developer_approved) out.push("not_approved");
  if (!p.transaction || p.transaction.txid !== txid) out.push("txid");
  return out;
}
