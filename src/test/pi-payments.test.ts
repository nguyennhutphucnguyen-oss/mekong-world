import { describe, expect, it, vi } from "vitest";
import { paymentProblems, completionProblems, type PiPayment } from "@/lib/mekong/pi-payments";
import { approvePiPaymentApi, completePiPaymentApi, cancelPiPaymentApi, getPiPayment } from "@/lib/mekong/pi-payments.server";
const order = { id: "11111111-1111-4111-8111-111111111111", amount_pi: 2.5, status: "created", payment_id: null, quote_expires_at: new Date(Date.now() + 60000).toISOString() };
const pay = (o: Partial<PiPayment> = {}): PiPayment => ({ identifier: "pay_1", user_uid: "uid_a", amount: 2.5, memo: "x", metadata: { order_id: order.id }, network: "Pi Testnet",
  status: { developer_approved: false, transaction_verified: false, developer_completed: false, cancelled: false, user_cancelled: false }, transaction: null, ...o });
const api = (body: unknown) => vi.fn(async () => Response.json(body));
describe("Pi Testnet payment verification (mocked Pi API)", () => {
  it("approves only a payment matching our stored order", () => { expect(paymentProblems(pay(), order, "uid_a")).toEqual([]); });
  it("rejects amount tampering", () => { expect(paymentProblems(pay({ amount: 0.01 }), order, "uid_a")).toContain("amount"); });
  it("rejects another payer, wrong order metadata and Mainnet", () => {
    expect(paymentProblems(pay({ user_uid: "uid_b" }), order, "uid_a")).toContain("payer");
    expect(paymentProblems(pay({ metadata: { order_id: "other" } }), order, "uid_a")).toContain("metadata");
    expect(paymentProblems(pay({ network: "Pi Network" }), order, "uid_a")).toContain("network");
  });
  it("rejects cancelled payments and expired quotes", () => {
    expect(paymentProblems(pay({ status: { ...pay().status, user_cancelled: true } }), order, "uid_a")).toContain("cancelled");
    expect(paymentProblems(pay(), { ...order, quote_expires_at: new Date(Date.now() - 1000).toISOString() }, "uid_a")).toContain("expired");
  });
  it("completes only with the approved payment and the matching txid", () => {
    const approved = pay({ status: { ...pay().status, developer_approved: true }, transaction: { txid: "tx_1", verified: true } });
    expect(completionProblems(approved, { ...order, status: "approved", payment_id: "pay_1" }, "uid_a", "tx_1")).toEqual([]);
    expect(completionProblems(approved, { ...order, status: "approved", payment_id: "pay_1" }, "uid_a", "tx_forged")).toContain("txid");
    expect(completionProblems(pay(), { ...order, status: "approved" }, "uid_a", "tx_1")).toContain("not_approved");
  });
  it("calls the Pi Platform endpoints with the server key", async () => {
    const f = api(pay());
    await getPiPayment("pay_1", "secret", f as never); await approvePiPaymentApi("pay_1", "secret", f as never);
    await completePiPaymentApi("pay_1", "tx_1", "secret", f as never); await cancelPiPaymentApi("pay_1", "secret", f as never);
    const calls = f.mock.calls as unknown as [string, RequestInit][];
    expect(calls.map(c => c[0])).toEqual(["https://api.minepi.com/v2/payments/pay_1", "https://api.minepi.com/v2/payments/pay_1/approve", "https://api.minepi.com/v2/payments/pay_1/complete", "https://api.minepi.com/v2/payments/pay_1/cancel"]);
    expect((calls[0]![1].headers as Record<string, string>)["Authorization"]).toBe("Key secret");
    expect(calls[2]![1].body).toBe(JSON.stringify({ txid: "tx_1" }));
  });
  it("fails closed when Pi rejects a call", async () => { await expect(approvePiPaymentApi("pay_1", "k", (async () => new Response("", { status: 401 })) as never)).rejects.toThrow(); });
});
