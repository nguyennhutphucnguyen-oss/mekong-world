import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY, formatUi } from "@/lib/mekong/ui-copy";
import { useQuery } from "@tanstack/react-query";
import { Car, Copy, ExternalLink, LocateFixed } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { travelReferencesQuery } from "@/lib/mekong/journey.queries";
import { rideLink } from "@/lib/mekong/place-links";
import { useActualLocation } from "./use-actual-location";
import { useMekong } from "./context";
interface Destination { name: string; address: string; latitude: number; longitude: number; country: string; city: string }
/** Book Ride: suggests founder-verified domestic providers; prefills where the provider supports it and never books automatically. */
export function SmartRide({ destination }: { destination: Destination }) {
 const uiCopy = useUiCopy();

  const { language } = useMekong(), en = language === "en";
  const sources = useQuery(travelReferencesQuery(destination.country));
  const providers = (sources.data ?? []).filter(r => r.kind === "transport" && (!r.city || r.city === destination.city));
  const gps = useActualLocation();
  const address = [destination.name, destination.address].filter(Boolean).join(", ");
  async function copy() { try { await navigator.clipboard.writeText(address); toast.success(en ? uiCopy.u_7be239cec8 : uiCopy.u_7be239cec8); } catch { toast.error(en ? uiCopy.u_bf11f851c8 : uiCopy.u_bf11f851c8); } }
  return <Dialog>
    <DialogTrigger asChild><Button variant="outline"><Car />{en ? uiCopy.u_3ca3286723 : uiCopy.u_3ca3286723}</Button></DialogTrigger>
    <DialogContent className="max-w-md">
      <DialogHeader><DialogTitle>{en ? uiCopy.u_3ca3286723 : uiCopy.u_3ca3286723}</DialogTitle><DialogDescription>{en ? formatUi(uiCopy.u_de7d6d61a3, [destination.name]) : formatUi(uiCopy.u_de7d6d61a3, [destination.name])}</DialogDescription></DialogHeader>
      <div className="grid gap-3">
        <Button variant={gps.position ? "secondary" : "outline"} disabled={gps.locating} onClick={gps.locate}><LocateFixed />{gps.position ? (en ? uiCopy.u_fc04bb719d : uiCopy.u_fc04bb719d) : (en ? uiCopy.u_a15ad7d918 : uiCopy.u_a15ad7d918)}</Button>
        {providers.map(p => { const link = rideLink(p, destination, gps.position); return <a key={p.id} href={link.url} target="_blank" rel="noopener noreferrer" className="settings-menu-row"><Car size={18} className="text-primary shrink-0" /><span className="min-w-0"><strong>{p.name}</strong><small>{link.prefilled ? (en ? uiCopy.u_c6aff0e202 : uiCopy.u_c6aff0e202) : (en ? uiCopy.u_b7c879ba73 : uiCopy.u_b7c879ba73)}</small></span><ExternalLink size={16} className="shrink-0" /></a>; })}
        {!providers.length && !sources.isPending && <p className="muted-note">{en ? uiCopy.u_fc604755a3 : uiCopy.u_fc604755a3}</p>}
        <Button variant="ghost" onClick={() => void copy()}><Copy />{en ? uiCopy.u_f7566ea278 : uiCopy.u_f7566ea278}</Button>
        <small className="muted-note">{en ? uiCopy.u_22bf57fcbe : uiCopy.u_22bf57fcbe}</small>
      </div>
    </DialogContent>
  </Dialog>;
}
