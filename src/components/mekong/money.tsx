import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Info } from "lucide-react";
import { getExchangeRates, refreshExchangeRates } from "@/lib/mekong/pricing.functions";
import { moneyParts, moneyText, type RateSnapshot } from "@/lib/mekong/money";
import { PI_COPY } from "@/lib/mekong/merchant-copy";
import { useMekong } from "./context";
import { useForegroundActivity, useScreenActivity } from "./use-screen-activity";

/** Shared cached rates (public last-good cache; members also trigger the existing throttled refresh). */
export function useRates(enabled = true) {
  const foreground = useForegroundActivity();
  const { user } = useMekong(), refresh = useServerFn(refreshExchangeRates);
  return useQuery({ queryKey: ["exchange-rates", user?.id ?? "public"], queryFn: async () => { if (user) { try { await refresh(); } catch { /* last-good cache stays */ } } return getExchangeRates(); }, enabled: enabled && foreground, staleTime: 60000, refetchInterval: enabled && foreground ? 60000 : false, refetchIntervalInBackground: false, refetchOnWindowFocus: false });
}
const localeOf = (l: string) => (l === "vi" ? "vi-VN" : l === "en" ? "en-US" : l);
/** Plain-text formatter for places without room for the component. */
export function useMoneyText() {
  const { language, localCurrency } = useMekong(), rates = useRates();
  return (amount: number, currency: string) => moneyText(amount, currency, localCurrency, rates.data as RateSnapshot, localeOf(language));
}
/** Every price in the app: "<display currency> · ≈ <x> π"; π hidden when missing or stale. */
export function Money({ amount, currency, className }: { amount: number; currency: string; className?: string }) {
  const { ref, active } = useScreenActivity<HTMLSpanElement>();
 const uiCopy = useUiCopy();

  const { preferredLanguage, language, localCurrency } = useMekong(), en = language === "en", rates = useRates(active), [open, setOpen] = useState(false);
  const p = moneyParts(amount, currency, localCurrency, rates.data as RateSnapshot, localeOf(language));
  const pc = PI_COPY[language === "en" ? "en" : "vi"], at = p.updatedAt ? new Date(p.updatedAt).toLocaleTimeString(uiCopy.locale, { hour: "2-digit", minute: "2-digit" }) : "—";
  return <span ref={ref} className={`money ${className ?? ""}`}>
    <span className="money-fiat">{p.fiat}</span>
    {p.pi ? <span className="money-pi"> · ≈ {p.pi}</span> : <small className="money-pi-missing"> · {p.piReason === "not_configured" ? pc.notConfigured : pc.updating}</small>}
    <button type="button" className="money-info" aria-expanded={open} aria-label={en ? uiCopy.u_715937f1ce : uiCopy.u_715937f1ce} onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(o => !o); }}><Info size={13} /></button>
    {open && <small className="money-detail" role="note">{formatUi(pc.attribution, [at])}{p.converted ? ` · ${en ? uiCopy.u_70f6ecdea1 : uiCopy.u_70f6ecdea1}: ${p.original}` : ""} · {en ? uiCopy.u_ab69ff1946 : uiCopy.u_ab69ff1946}</small>}
  </span>;
}
