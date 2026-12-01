import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Coins, HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PiSafetyCallout } from "./pi-browser-open";
import { PI_COPY, MERCHANT_COPY } from "@/lib/mekong/merchant-copy";
import { TIP_AMOUNTS } from "@/lib/mekong/pi-payments";
import { isPiEnvironment, startPiPayment } from "@/lib/mekong/pi-sdk";
import { formatPi } from "@/lib/mekong/money";
import { getPiPaymentsConfig, createPiOrder, approvePiOrder, completePiOrder, cancelPiOrder, reconcileIncompletePiPayment, getBusinessPiPayments } from "@/lib/mekong/pi-payments.functions";
import { Money } from "./money";
import { useMekong } from "./context";

type OrderInput = { kind: "business"; item_id: string } | { kind: "tip"; amount: number };
/** Pi SDK payment flow: server order → approve → complete; cancel/error and incomplete payments reconcile on the server. */
function usePiPay() {
  const create = useServerFn(createPiOrder), approve = useServerFn(approvePiOrder), complete = useServerFn(completePiOrder), cancel = useServerFn(cancelPiOrder), reconcile = useServerFn(reconcileIncompletePiPayment);
  const client = useQueryClient(), { language } = useMekong(), pc = PI_COPY[language];
  return useMutation({
    mutationFn: async (input: OrderInput) => {
      const order = await create({ data: input });
      await new Promise<void>((resolve, reject) => {
        void startPiPayment(order, {
          onReadyForServerApproval: id => { approve({ data: { order_id: order.order_id, payment_id: id } }).catch(reject); },
          onReadyForServerCompletion: (id, txid) => { complete({ data: { order_id: order.order_id, payment_id: id, txid } }).then(() => resolve(), reject); },
          onCancel: () => { void cancel({ data: { order_id: order.order_id, reason: "cancel" } }); reject(new Error(pc.cancelled)); },
          onError: e => { void cancel({ data: { order_id: order.order_id, reason: "error" } }); reject(e); },
        }, payment => {
          const id = payment && typeof payment === "object" && "identifier" in payment ? String((payment as { identifier: unknown }).identifier) : "";
          if (id) void reconcile({ data: { payment_id: id } });
        }).catch(reject);
      });
    },
    onSuccess: () => { toast.success(pc.paid); void client.invalidateQueries({ queryKey: ["private", "pi-payments"] }); },
    onError: e => toast.error(e instanceof Error ? e.message : pc.failed),
  });
}
function usePiReady() {
  const cfg = useServerFn(getPiPaymentsConfig), q = useQuery({ queryKey: ["pi-payments-config"], queryFn: () => cfg(), staleTime: 300000 });
  const [inPi, setInPi] = useState(false);
  useEffect(() => { setInPi(isPiEnvironment()); }, []);
  return { enabled: q.data?.enabled === true, inPi };
}
export function PayWithPi({ input, label }: { input: OrderInput; label?: string }) {
  const { language, user } = useMekong(), pc = PI_COPY[language], { enabled, inPi } = usePiReady(), pay = usePiPay(), [confirm, setConfirm] = useState(false);
  if (!user) return null;
  if (!enabled) return <small className="text-muted-foreground">{pc.disabled}</small>;
  if (!inPi) return <small className="text-muted-foreground">{pc.openPi}</small>;
  return <>
    <Button type="button" size="sm" className="h-10" disabled={pay.isPending} onClick={() => setConfirm(true)}><Coins />{pay.isPending ? pc.paying : label ?? pc.pay}</Button>
    <Sheet open={confirm} onOpenChange={setConfirm}><SheetContent side="bottom" className="grid gap-4">
      <SheetHeader><SheetTitle>{label ?? pc.pay}</SheetTitle><SheetDescription>{pc.testnet}</SheetDescription></SheetHeader>
      <PiSafetyCallout />
      <Button type="button" className="h-12" disabled={pay.isPending} onClick={() => { setConfirm(false); pay.mutate(input); }}><Coins />{pc.pay}</Button>
    </SheetContent></Sheet></>;
}
/** Small MEKONG WORLD tip on Pi Testnet. */
export function TipPi() {
  const { language, user } = useMekong(), pc = PI_COPY[language];
  if (!user) return null;
  return <section className="biz-card grid gap-2" aria-labelledby="tip-h"><h3 id="tip-h" className="flex items-center gap-2 font-semibold"><HeartHandshake size={18} />{pc.tip}</h3>
    <p className="text-sm text-muted-foreground">{pc.tipNote} {pc.testnet}</p>
    <div className="flex flex-wrap gap-2">{TIP_AMOUNTS.map(a => <PayWithPi key={a} input={{ kind: "tip", amount: a }} label={formatPi(a, language === "vi" ? "vi-VN" : "en-US")} />)}</div></section>;
}
/** Merchant centre: received Pi Testnet payments; test businesses can also run a sandbox payment. */
export function BusinessPiPayments({ placeId, isTest = false }: { placeId: string; isTest?: boolean }) {
  const { language, user } = useMekong(), mc = MERCHANT_COPY[language], pc = PI_COPY[language], get = useServerFn(getBusinessPiPayments);
  const q = useQuery({ queryKey: ["private", "pi-payments", placeId, user?.id], queryFn: () => get({ data: { place_id: placeId } }), enabled: !!user, retry: false });
  const locale = language === "vi" ? "vi-VN" : "en-US";
  return <section className="mt-5 mb-8" aria-labelledby="mc-pay"><h2 id="mc-pay" className="mc-h2">{mc.payments} <small className="biz-chip">{mc.sandbox}</small></h2>
    {q.isPending ? <p className="muted-note">…</p> : q.isError ? <p className="muted-note">{pc.disabled}</p> : <>
      {!q.data.orders.length ? <p className="muted-note">{mc.noPayments}</p> : <ul className="mc-list">{q.data.orders.map(o => <li key={o.id} className="biz-card grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm"><span className="truncate">{o.item_name}</span><strong>{formatPi(o.amount_pi, locale)}</strong></li>)}</ul>}
      {isTest && q.data.items.length > 0 && <ul className="mc-list mt-3">{q.data.items.map(i => <li key={i.id} className="biz-card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm"><span className="min-w-0"><span className="block truncate">{i.name}</span><Money amount={i.price_amount} currency={i.currency_code} /></span><PayWithPi input={{ kind: "business", item_id: i.id }} /></li>)}</ul>}
    </>}
  </section>;
}
