import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { TIP_AMOUNTS, paymentProblems, completionProblems, piPaymentSchema } from "./pi-payments";

const key = () => process.env["PI_NETWORK_API_KEY"];
const fail = (msg: string): never => { throw new Error(msg); };
async function admin() { return (await import("@/integrations/supabase/client.server")).supabaseAdmin; }
async function payerUid(userId: string) {
  const db = await admin(); const r = await db.from("pi_identity_links").select("pi_uid").eq("user_id", userId).maybeSingle();
  return r.data?.pi_uid ?? fail("Link your Pi account first");
}
async function event(orderId: string, status: string, details: Record<string, unknown> = {}) {
  const db = await admin(); await db.from("pi_payment_events").insert({ order_id: orderId, status, details: details as never });
}

export const getPiPaymentsConfig = createServerFn({ method: "GET" }).handler(async () => ({ enabled: !!key(), sandbox: true }));

/** Creates an order whose π amount is computed on the server from the stored price and a 10-minute quote. */
export const createPiOrder = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.discriminatedUnion("kind", [z.object({ kind: z.literal("business"), item_id: z.uuid() }), z.object({ kind: z.literal("tip"), amount: z.number().refine(v => TIP_AMOUNTS.some(t => t === v)) })]).parse(i))
  .handler(async ({ data, context }) => {
    if (!key()) fail("Pi payments are not enabled");
    const { requireAppLockVerification } = await import("./app-lock.server"); await requireAppLockVerification(context, "payments");
    await payerUid(context.userId);
    const db = await admin();
    let row: { kind: "business" | "tip"; place_id: string | null; item_id: string | null; item_name: string; fiat_amount: number | null; fiat_currency: string | null; pi_usd: number | null; amount_pi: number; memo: string; quote_expires_at: string };
    if (data.kind === "tip") {
      row = { kind: "tip", place_id: null, item_id: null, item_name: "MEKONG WORLD tip", fiat_amount: null, fiat_currency: null, pi_usd: null, amount_pi: data.amount, memo: "MEKONG WORLD tip (Testnet)", quote_expires_at: new Date(Date.now() + 600000).toISOString() };
    } else {
      const item = await db.from("place_items").select("id,name,price_amount,currency_code,active,places!inner(id,name,verified,is_published,is_test,deleted_at,owner_id)").eq("id", data.item_id).single();
      if (item.error || !item.data.active || item.data.price_amount === null) fail("Item unavailable");
      const p = item.data!.places as unknown as { id: string; name: string; verified: boolean; is_published: boolean; is_test: boolean; deleted_at: string | null; owner_id: string | null };
      const founder = (await context.supabase.rpc("is_founder")).data === true;
      // Only verified published businesses, or owner test businesses for the app owner.
      if (p.deleted_at || !(p.verified && p.is_published && !p.is_test || p.is_test && founder)) fail("This business cannot receive Pi payments");
      if (p.owner_id === context.userId && !p.is_test) fail("You cannot pay your own business");
      const rates = await db.from("exchange_rate_cache").select("fiat,pi_usd,pi_at,pi_status,pi_source").eq("id", "global").single();
      const { parseRates, lockPiQuote } = await import("./pricing");
      const quote = rates.data && rates.data.pi_source === "coinmarketcap" ? lockPiQuote(Number(item.data!.price_amount), item.data!.currency_code, parseRates(rates.data.fiat), rates.data.pi_usd, rates.data.pi_at, rates.data.pi_status) : null;
      if (!quote) fail("Pi price not configured or updating");
      row = { kind: "business", place_id: p.id, item_id: item.data!.id, item_name: item.data!.name.slice(0, 200), fiat_amount: Number(item.data!.price_amount), fiat_currency: item.data!.currency_code, pi_usd: quote!.piUsd, amount_pi: quote!.amountPi, memo: `${item.data!.name} · ${p.name}`.slice(0, 110), quote_expires_at: quote!.expiresAt };
    }
    const r = await db.from("pi_orders").insert({ ...row, payer_id: context.userId }).select("id,amount_pi,memo,quote_expires_at").single();
    if (r.error) fail("Order could not be created");
    await event(r.data!.id, "created", { amount_pi: r.data!.amount_pi });
    return { order_id: r.data!.id, amount: Number(r.data!.amount_pi), memo: r.data!.memo, expires_at: r.data!.quote_expires_at };
  });

async function loadOrder(orderId: string, userId: string) {
  const db = await admin(); const r = await db.from("pi_orders").select("*").eq("id", orderId).eq("payer_id", userId).single();
  return r.data ?? fail("Order not found");
}
/** onReadyForServerApproval: verify Pi's payment record against our order before approving. Idempotent. */
export const approvePiOrder = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ order_id: z.uuid(), payment_id: z.string().min(1).max(120) }).parse(i))
  .handler(async ({ data, context }) => {
    const k = key() ?? fail("Pi payments are not enabled");
    const { requireAppLockVerification } = await import("./app-lock.server"); await requireAppLockVerification(context, "payments");
    const order = await loadOrder(data.order_id, context.userId), uid = await payerUid(context.userId);
    if (order.status === "approved" && order.payment_id === data.payment_id) return { status: "approved" };
    if (order.status !== "created") fail("Order is no longer payable");
    const { getPiPayment, approvePiPaymentApi } = await import("./pi-payments.server");
    const payment = await getPiPayment(data.payment_id, k);
    const problems = paymentProblems(payment, { ...order, amount_pi: Number(order.amount_pi) }, uid);
    if (problems.length) { await event(order.id, "rejected", { problems, payment_id: data.payment_id }); fail("Payment does not match the order"); }
    await approvePiPaymentApi(data.payment_id, k);
    const db = await admin();
    await db.from("pi_orders").update({ status: "approved", payment_id: data.payment_id, updated_at: new Date().toISOString() }).eq("id", order.id).eq("status", "created");
    await event(order.id, "approved", { payment_id: data.payment_id });
    return { status: "approved" };
  });
async function finish(order: { id: string; place_id: string | null; amount_pi: number; status: string; payment_id: string | null; quote_expires_at: string }, paymentId: string, txid: string, uid: string, k: string) {
  if (order.status === "completed") return { status: "completed" };
  const { getPiPayment, completePiPaymentApi } = await import("./pi-payments.server");
  const payment = await getPiPayment(paymentId, k);
  const problems = completionProblems(payment, { ...order, amount_pi: Number(order.amount_pi) }, uid, txid);
  if (problems.length) { await event(order.id, "completion_rejected", { problems }); fail("Payment could not be verified"); }
  await completePiPaymentApi(paymentId, txid, k);
  const db = await admin();
  await db.from("pi_orders").update({ status: "completed", payment_id: paymentId, txid, updated_at: new Date().toISOString() }).eq("id", order.id).in("status", ["created", "approved"]);
  await event(order.id, "completed", { txid });
  if (order.place_id) {
    const place = await db.from("places").select("owner_id,is_test").eq("id", order.place_id).single();
    if (place.data?.owner_id && !place.data.is_test) await db.from("notifications").insert({ user_id: place.data.owner_id, type: "payment_received", place_id: order.place_id, group_key: `payment:${order.id}` });
  }
  return { status: "completed" };
}
/** onReadyForServerCompletion: verify the txid on Pi's record, then complete. */
export const completePiOrder = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ order_id: z.uuid(), payment_id: z.string().min(1).max(120), txid: z.string().min(1).max(200) }).parse(i))
  .handler(async ({ data, context }) => {
    const k = key() ?? fail("Pi payments are not enabled");
    const order = await loadOrder(data.order_id, context.userId);
    if (order.payment_id && order.payment_id !== data.payment_id) fail("Payment does not match the order");
    return finish({ ...order, amount_pi: Number(order.amount_pi) }, data.payment_id, data.txid, await payerUid(context.userId), k);
  });
export const cancelPiOrder = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ order_id: z.uuid(), reason: z.enum(["cancel", "error"]) }).parse(i))
  .handler(async ({ data, context }) => {
    const order = await loadOrder(data.order_id, context.userId);
    if (order.status === "completed") return { status: "completed" };
    const db = await admin();
    await db.from("pi_orders").update({ status: data.reason === "cancel" ? "cancelled" : "failed", updated_at: new Date().toISOString() }).eq("id", order.id).in("status", ["created", "approved"]);
    await event(order.id, data.reason === "cancel" ? "cancelled" : "failed");
    return { status: data.reason === "cancel" ? "cancelled" : "failed" };
  });
/** onIncompletePaymentFound: complete when Pi recorded a matching transaction, otherwise cancel it on the server. */
export const reconcileIncompletePiPayment = createServerFn({ method: "POST" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ payment_id: z.string().min(1).max(120) }).parse(i))
  .handler(async ({ data, context }) => {
    const k = key() ?? fail("Pi payments are not enabled");
    const uid = await payerUid(context.userId);
    const { getPiPayment, cancelPiPaymentApi } = await import("./pi-payments.server");
    const payment = piPaymentSchema.parse(await getPiPayment(data.payment_id, k));
    if (payment.user_uid !== uid) fail("Payment belongs to another Pi account");
    const orderId = payment.metadata?.order_id;
    const db = await admin();
    const order = orderId ? (await db.from("pi_orders").select("*").eq("id", orderId).eq("payer_id", context.userId).maybeSingle()).data : null;
    if (order && payment.transaction?.txid) return finish({ ...order, amount_pi: Number(order.amount_pi) }, payment.identifier, payment.transaction.txid, uid, k);
    await cancelPiPaymentApi(payment.identifier, k);
    if (order) { await db.from("pi_orders").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", order.id).neq("status", "completed"); await event(order.id, "incomplete_cancelled"); }
    return { status: "cancelled" };
  });
/** Completed payments for a business the caller manages (RLS also scopes rows). */
export const getBusinessPiPayments = createServerFn({ method: "GET" }).middleware([requireActiveAccount])
  .inputValidator(i => z.object({ place_id: z.uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const allowed = await context.supabase.rpc("manages_business", { _place: data.place_id });
    if (allowed.data !== true) fail("Business access required");
    const [orders, items] = await Promise.all([
      context.supabase.from("pi_orders").select("id,item_name,amount_pi,fiat_amount,fiat_currency,status,created_at").eq("place_id", data.place_id).eq("status", "completed").order("created_at", { ascending: false }).limit(50),
      context.supabase.from("place_items").select("id,name,price_amount,currency_code").eq("place_id", data.place_id).eq("active", true).not("price_amount", "is", null).order("sort_order").limit(20),
    ]);
    if (orders.error) fail("Payments unavailable");
    return { orders: orders.data!.map(o => ({ ...o, amount_pi: Number(o.amount_pi) })), items: (items.data ?? []).map(i => ({ ...i, price_amount: Number(i.price_amount) })) };
  });
/** Owner console › Revenue & Pi: price history, feed status, usage and payment totals. */
export const getPiRevenue = createServerFn({ method: "GET" }).middleware([requireFounder]).handler(async ({ context }) => {
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const [samples, cache, orders] = await Promise.all([
    context.supabase.from("pi_price_samples").select("price_usd,status,error,fetched_at").gte("fetched_at", since).order("fetched_at").limit(2100),
    context.supabase.from("exchange_rate_cache").select("pi_usd,pi_at,pi_status,pi_source,pi_error,pi_api_calls,pi_checked_at").eq("id", "global").single(),
    context.supabase.from("pi_orders").select("status,amount_pi,kind").gte("created_at", since).limit(2000),
  ]);
  if (samples.error || cache.error) fail("Pi revenue unavailable");
  const done = (orders.data ?? []).filter(o => o.status === "completed");
  return { samples: samples.data!.map(s => ({ ...s, price_usd: s.price_usd === null ? null : Number(s.price_usd) })), cache: cache.data!, configured: !!process.env["COINMARKETCAP_API_KEY"], paymentsEnabled: !!key(),
    totals: { completed: done.length, pi: done.reduce((a, o) => a + Number(o.amount_pi), 0), tips: done.filter(o => o.kind === "tip").length } };
});
