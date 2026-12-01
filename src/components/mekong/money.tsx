import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Info } from "lucide-react";
import { getExchangeRates, refreshExchangeRates } from "@/lib/mekong/pricing.functions";
import { moneyParts, moneyText, type RateSnapshot } from "@/lib/mekong/money";
import { useMekong } from "./context";

/** Shared cached rates (public last-good cache; members also trigger the existing throttled refresh). */
export function useRates() {
  const { user } = useMekong(), refresh = useServerFn(refreshExchangeRates);
  return useQuery({ queryKey: ["exchange-rates", user?.id ?? "public"], queryFn: async () => { if (user) { try { await refresh(); } catch { /* last-good cache stays */ } } return getExchangeRates(); }, staleTime: 60000, refetchInterval: 60000 });
}
const localeOf = (l: string) => (l === "vi" ? "vi-VN" : l === "en" ? "en-US" : l);
/** Plain-text formatter for places without room for the component. */
export function useMoneyText() {
  const { preferredLanguage, localCurrency } = useMekong(), rates = useRates();
  return (amount: number, currency: string) => moneyText(amount, currency, localCurrency, rates.data as RateSnapshot, localeOf(preferredLanguage));
}
/** Every price in the app: "<display currency> · ≈ <x> π"; π hidden when missing or stale. */
export function Money({ amount, currency, className }: { amount: number; currency: string; className?: string }) {
  const { preferredLanguage, language, localCurrency } = useMekong(), en = language === "en", rates = useRates(), [open, setOpen] = useState(false);
  const p = moneyParts(amount, currency, localCurrency, rates.data as RateSnapshot, localeOf(preferredLanguage));
  const at = p.updatedAt ? new Date(p.updatedAt).toLocaleString(localeOf(preferredLanguage)) : "—";
  return <span className={`money ${className ?? ""}`}>
    <span className="money-fiat">{p.fiat}</span>
    {p.pi ? <span className="money-pi"> · ≈ {p.pi}</span> : <small className="money-pi-missing"> · {en ? "π not updated" : "π chưa cập nhật"}</small>}
    <button type="button" className="money-info" aria-expanded={open} aria-label={en ? "Rate details" : "Chi tiết tỷ giá"} onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(o => !o); }}><Info size={13} /></button>
    {open && <small className="money-detail" role="note">{en ? `Reference rate, updated ${at}` : `Tỷ giá tham khảo, cập nhật ${at}`}{p.converted ? ` · ${en ? "Original" : "Giá gốc"}: ${p.original}` : ""} · {en ? "Market estimate; not a payment offer." : "Ước tính thị trường, không phải đề nghị thanh toán."}</small>}
  </span>;
}
