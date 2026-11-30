import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./account-middleware";
import { FIAT_CODES } from "./place-validation";
import { fiatResponseSchema, piResponseSchema } from "./pricing";
export const getExchangeRates = createServerFn({method:"GET"}).handler(async()=>{
  const {publicDatabase}=await import("./public-db.server");
  const url=process.env['SUPABASE_URL'];const key=process.env['SUPABASE_PUBLISHABLE_KEY'];
  if(!url||!key)throw new Error("Rates unavailable");
  const r=await publicDatabase(url,key).from("exchange_rate_cache").select("fiat,fiat_dates,fiat_at,pi_usd,pi_at,checked_at,refresh_seconds,fiat_error,pi_error").eq("id","global").single();
  if(r.error)throw new Error("Rates unavailable");return r.data;
});
export const refreshExchangeRates=createServerFn({method:"POST"}).middleware([requireActiveAccount]).handler(async()=>{
  const {supabaseAdmin:db}=await import("@/integrations/supabase/client.server");
  const claim=await db.rpc("claim_rate_refresh");if(claim.error)throw new Error("Rates unavailable"); if(!claim.data)return true;
  // A persistent lease deduplicates all users; source failures never erase last good data.
  await Promise.all([
    (async()=>{try{
      const r=await fetch("https://api.frankfurter.dev/v2/rates?base=USD",{signal:AbortSignal.timeout(10000)});
      if(r.status===429){await db.from("exchange_rate_cache").update({checked_at:new Date(Date.now()+Math.max(300,Number(r.headers.get("Retry-After"))||300)*1000).toISOString()}).eq("id","global");}
      if(!r.ok)throw new Error(`Fiat provider unavailable (${r.status})`);
      const rows=fiatResponseSchema.parse(await r.json());const rates:Record<string,number>={USD:1};const dates:Record<string,string>={USD:new Date().toISOString()};
      for(const row of rows.filter(row=>FIAT_CODES.includes(row.quote))){rates[row.quote]=row.rate;dates[row.quote]=`${row.date}T00:00:00Z`;}
      const oldest=rows.map(r=>r.date).sort()[0];if(!oldest)throw new Error("Missing rate date");
      const saved=await db.from("exchange_rate_cache").update({fiat:rates,fiat_dates:dates,fiat_at:`${oldest}T00:00:00Z`,fiat_error:""}).eq("id","global");if(saved.error)throw new Error("Rate storage unavailable");
    }catch(e){await db.from("exchange_rate_cache").update({fiat_error:e instanceof Error?e.message:"Fiat rates unavailable"}).eq("id","global");}})(),
    (async()=>{try{
      const r=await fetch("https://api.coingecko.com/api/v3/simple/price?ids=pi-network&vs_currencies=usd&include_last_updated_at=true",{signal:AbortSignal.timeout(10000)});
      if(r.status===429){await db.from("exchange_rate_cache").update({checked_at:new Date(Date.now()+Math.max(300,Number(r.headers.get("Retry-After"))||300)*1000).toISOString()}).eq("id","global");}
      if(!r.ok)throw new Error(`Pi provider unavailable (${r.status})`);
      const quote=piResponseSchema.parse(await r.json())["pi-network"];
      const saved=await db.from("exchange_rate_cache").update({pi_usd:quote.usd,pi_at:new Date(quote.last_updated_at*1000).toISOString(),pi_error:""}).eq("id","global");if(saved.error)throw new Error("Rate storage unavailable");
    }catch(e){await db.from("exchange_rate_cache").update({pi_error:e instanceof Error?e.message:"Pi quote unavailable"}).eq("id","global");}})(),
  ]);
  await db.from("exchange_rate_cache").update({lease_until:null}).eq("id","global");return true;
});
export const configureRateRefresh=createServerFn({method:"POST"}).middleware([requireActiveAccount]).inputValidator(input=>z.number().int().min(60).max(86400).parse(input)).handler(async({data,context})=>{
  const founder=await context.supabase.rpc("is_founder");if(founder.data!==true)throw new Error("Founder required");
  const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
  const r=await supabaseAdmin.from("exchange_rate_cache").update({refresh_seconds:data}).eq("id","global");if(r.error)throw new Error("Could not update refresh");return true;
});
