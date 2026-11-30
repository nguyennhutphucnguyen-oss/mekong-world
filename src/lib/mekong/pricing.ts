import { z } from "zod";
export const fiatResponseSchema = z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>Number.isFinite(Date.parse(s))), base: z.literal("USD"), quote: z.string().min(1).max(20), rate: z.number().finite().positive() })).min(1);
export const piResponseSchema = z.object({ "pi-network": z.object({ usd: z.number().finite().positive(), last_updated_at: z.number().positive() }) });
export function parseRates(value: unknown): Record<string,number> {
  const r=z.record(z.string(),z.number().finite().positive()).safeParse(value); return r.success?r.data:{};
}
export function convertPrice(amount:number, from:string, to:string, rates:Record<string,number>, piUsd:number|null) {
  if(from===to) return amount;
  const source=rates[from]; const target=to==="PI"?piUsd:rates[to];
  if(!source || !target || !Number.isFinite(source) || !Number.isFinite(target) || source<=0 || target<=0) return null;
  return to==="PI" ? amount/source/target : amount/source*target;
}
export function rateIsStale(at:string|null, kind:"fiat"|"pi", now=Date.now()) {
  return !at || !Number.isFinite(Date.parse(at)) || now-Date.parse(at)>(kind==="pi"?300000:3*86400000) || Date.parse(at)>now+300000;
}
