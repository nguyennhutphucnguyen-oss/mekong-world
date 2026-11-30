import { useQuery } from "@tanstack/react-query";
import { Car,ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { travelReferencesQuery } from "@/lib/mekong/journey.queries";
import { useMekong } from "./context";
export function SmartRide({country,city}:{country:string;city:string}) {
  const {language}=useMekong(),en=language==="en";const sources=useQuery(travelReferencesQuery(country));const providers=(sources.data??[]).filter(r=>r.kind==="transport"&&(!r.city||r.city===city));
  return <details className="nearby-controls"><summary><Car size={16}/>Smart Ride</summary><div className="grid gap-3 mt-3">{providers.map(p=><div key={p.id}><Button asChild variant="outline" size="sm"><a href={p.source_url} target="_blank" rel="noopener noreferrer">{p.name}<ExternalLink/></a></Button><p className="muted-note text-xs mt-2">{p.body} · {p.verified_at}</p></div>)}{!providers.length&&<p className="muted-note">{en?"No locally verified provider in the directory yet.":"Chưa có nhà cung cấp tại đây trong danh sách đã xác minh."}</p>}<Button asChild variant="outline" size="sm" className="justify-self-start"><a href="https://www.uber.com/global/en/cities/" target="_blank" rel="noopener noreferrer">{en?"Official worldwide Uber city directory":"Danh sách thành phố Uber chính thức"}<ExternalLink/></a></Button><small className="muted-note">{en?"Check local coverage and current fares with the provider. No booking or payment occurs here.":"Kiểm tra phạm vi và giá với nhà cung cấp. Không đặt chuyến hay thanh toán tại đây."}</small></div></details>;
}