import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { useState } from "react";
import { Check, ChevronRight, Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { FIAT_CODES } from "@/lib/mekong/place-validation";
import { useMekong } from "./context";

export function DisplayCurrencyRow({ initiallyOpen = false }: { initiallyOpen?: boolean }) {
 const uiCopy = useUiCopy();

  const { language, localCurrency, setLocalCurrency } = useMekong(), en = language === "en";
  const [open, setOpen] = useState(initiallyOpen);
  const currencies = [...new Set(["VND", "USD", "EUR", ...FIAT_CODES])];
  return <>
    <Button type="button" variant="ghost" className="settings-row" onClick={() => setOpen(true)}><Coins size={20} className="shrink-0 text-primary"/><span className="flex-1 min-w-0 text-left">{en ? uiCopy.u_8d7641c693 : uiCopy.u_8d7641c693}</span><span className="text-sm text-muted-foreground">{localCurrency} · π</span><ChevronRight size={18} className="shrink-0 text-muted-foreground"/></Button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto"><SheetHeader><SheetTitle>{en ? uiCopy.u_8d7641c693 : uiCopy.u_8d7641c693}</SheetTitle></SheetHeader><div className="settings-group mt-3">{currencies.map(c => <Button key={c} type="button" variant="ghost" className="settings-row" onClick={() => {setLocalCurrency(c); setOpen(false);}}><span className="flex-1 text-left">{c} · π</span>{localCurrency === c && <Check size={18} className="text-primary"/>}</Button>)}</div></SheetContent></Sheet>
  </>;
}