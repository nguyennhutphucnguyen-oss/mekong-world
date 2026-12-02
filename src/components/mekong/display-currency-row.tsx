import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useMemo, useState } from "react";
import { Check, ChevronRight, Coins, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import {orderedCurrencies} from "@/lib/mekong/currency-catalog";
import {CountryFlag} from "./country-flag";
import { useMekong } from "./context";

export function DisplayCurrencyRow({ initiallyOpen = false, country }: { initiallyOpen?: boolean; country?: string }) {
 const uiCopy = useUiCopy();

  const { language, localCurrency, setLocalCurrency, profileCountry } = useMekong(), en = language === "en";
  const [open, setOpen] = useState(initiallyOpen);
  const [search,setSearch]=useState("");
  const currencies=useMemo(()=>orderedCurrencies(language,country??profileCountry,search),[language,country,profileCountry,search]);
  return <>
    <Button type="button" variant="ghost" className="settings-row" onClick={() => setOpen(true)}><Coins size={20} className="shrink-0 text-primary"/><span className="flex-1 min-w-0 text-left">{en ? uiCopy.u_8d7641c693 : uiCopy.u_8d7641c693}</span><span className="text-sm text-muted-foreground">{localCurrency} · π</span><ChevronRight size={18} className="shrink-0 text-muted-foreground"/></Button>
    <Sheet open={open} onOpenChange={value=>{setOpen(value);if(!value)setSearch("");}}><SheetContent side="bottom" className="h-[80dvh] flex flex-col"><SheetHeader><SheetTitle>{en ? uiCopy.u_8d7641c693 : uiCopy.u_8d7641c693}</SheetTitle></SheetHeader><div className="relative mt-3 shrink-0"><Search size={18} className="absolute left-3 top-3 text-muted-foreground"/><Input className="pl-10 text-base" value={search} onChange={e=>setSearch(e.target.value)} maxLength={80} aria-label={en?"Search currencies":"Tìm tiền tệ"} placeholder={en?"Code, currency or country":"Mã tiền, tên tiền hoặc quốc gia"}/></div><div className="settings-group mt-3 min-h-0 flex-1 overflow-y-auto" role="group" aria-label={en?"Currencies":"Danh sách tiền tệ"}>{currencies.map(c => <Button key={c.code} type="button" variant="ghost" className="settings-row h-auto" aria-pressed={localCurrency===c.code} onClick={() => {setLocalCurrency(c.code); setOpen(false);setSearch("");}}><CountryFlag code={c.representative??"ZZ"} language={language}/><span className="min-w-0 flex-1 text-left whitespace-normal"><span className="block text-sm font-semibold">{c.code} · π</span><span className="block text-sm text-muted-foreground">{c.name}</span></span>{localCurrency === c.code && <Check size={18} className="shrink-0 text-primary"/>}</Button>)}{!currencies.length&&<p className="p-3 text-sm text-muted-foreground">{en?"No matching currencies":"Không tìm thấy tiền tệ phù hợp"}</p>}</div></SheetContent></Sheet>
  </>;
}