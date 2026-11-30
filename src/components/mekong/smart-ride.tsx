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
  const { language } = useMekong(), en = language === "en";
  const sources = useQuery(travelReferencesQuery(destination.country));
  const providers = (sources.data ?? []).filter(r => r.kind === "transport" && (!r.city || r.city === destination.city));
  const gps = useActualLocation();
  const address = [destination.name, destination.address].filter(Boolean).join(", ");
  async function copy() { try { await navigator.clipboard.writeText(address); toast.success(en ? "Address copied" : "Đã sao chép địa chỉ"); } catch { toast.error(en ? "Copy unavailable" : "Không sao chép được"); } }
  return <Dialog>
    <DialogTrigger asChild><Button variant="outline"><Car />{en ? "Book Ride" : "Đặt xe"}</Button></DialogTrigger>
    <DialogContent className="max-w-md">
      <DialogHeader><DialogTitle>{en ? "Book a ride" : "Đặt xe"}</DialogTitle><DialogDescription>{en ? `To ${destination.name}. You confirm the booking in the provider's app.` : `Đến ${destination.name}. Bạn xác nhận đặt xe trong ứng dụng của nhà cung cấp.`}</DialogDescription></DialogHeader>
      <div className="grid gap-3">
        <Button variant={gps.position ? "secondary" : "outline"} disabled={gps.locating} onClick={gps.locate}><LocateFixed />{gps.position ? (en ? "Pickup: your current location" : "Điểm đón: vị trí hiện tại") : (en ? "Use my location as pickup" : "Dùng vị trí của tôi làm điểm đón")}</Button>
        {providers.map(p => { const link = rideLink(p, destination, gps.position); return <a key={p.id} href={link.url} target="_blank" rel="noopener noreferrer" className="settings-menu-row"><Car size={18} className="text-primary shrink-0" /><span className="min-w-0"><strong>{p.name}</strong><small>{link.prefilled ? (en ? "Pickup and destination prefilled" : "Đã điền sẵn điểm đón và điểm đến") : (en ? "Opens the official app or site · paste the address" : "Mở ứng dụng/trang chính thức · dán địa chỉ")}</small></span><ExternalLink size={16} className="shrink-0" /></a>; })}
        {!providers.length && !sources.isPending && <p className="muted-note">{en ? "No verified ride provider for this area yet. Copy the address into your preferred local app." : "Chưa có nhà cung cấp xe đã xác minh cho khu vực này. Hãy sao chép địa chỉ vào ứng dụng bạn dùng."}</p>}
        <Button variant="ghost" onClick={() => void copy()}><Copy />{en ? "Copy destination address" : "Sao chép địa chỉ điểm đến"}</Button>
        <small className="muted-note">{en ? "Fares and coverage are set by the provider. Nothing is booked or paid here." : "Giá và phạm vi do nhà cung cấp quyết định. Không đặt chuyến hay thanh toán tại đây."}</small>
      </div>
    </DialogContent>
  </Dialog>;
}
