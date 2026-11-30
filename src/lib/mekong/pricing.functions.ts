import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
export const getExchangeRates = createServerFn({method:"GET"}).handler(async()=>{
  const {publicDatabase}=await import("./public-db.server");
  const url=process.env['SUPABASE_URL'];const key=process.env['SUPABASE_PUBLISHABLE_KEY'];
  if(!url||!key)throw new Error("Rates unavailable");
  const r=await publicDatabase(url,key).from("exchange_rate_cache").select("fiat,fiat_dates,fiat_at,pi_usd,pi_at,checked_at,refresh_seconds,fiat_error,pi_error").eq("id","global").single();
  if(r.error)throw new Error("Rates unavailable");return r.data;
});
export const refreshExchangeRates=createServerFn({method:"POST"}).middleware([requireActiveAccount]).handler(async()=>{
  const { refreshSharedRates } = await import("./pricing-refresh.server");
  await refreshSharedRates();
  return true;
});
export const configureRateRefresh=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(input=>z.number().int().min(60).max(86400).parse(input)).handler(async({data,context})=>{
  const founder=await context.supabase.rpc("is_founder");if(founder.data!==true)throw new Error("Founder required");
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const r=await supabaseAdmin.from("exchange_rate_cache").update({refresh_seconds:data}).eq("id","global");if(r.error)throw new Error("Could not update refresh");return true;
});
