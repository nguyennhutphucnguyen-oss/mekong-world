import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { foldArea, loadRegions, regionName, searchRegions, type Region } from "@/lib/mekong/admin-areas";
import { listLocalities } from "@/lib/mekong/global-places.functions";

export type AreaPick = { code: string; name: string; latitude: number; longitude: number };
type Props = { label: string; value: string; disabled?: boolean; en: boolean; onPick: (a: AreaPick) => void };

function AreaSheet({ label, value, disabled, en, onPick, rows, search, setSearch, loading, empty }: Props & { rows: AreaPick[]; search: string; setSearch: (s: string) => void; loading: boolean; empty: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <Button type="button" variant="outline" aria-label={label} aria-haspopup="dialog" disabled={disabled} className="w-full justify-start min-h-10 h-auto" onClick={() => setOpen(true)}>
      <MapPin className="text-primary" /><span className={`min-w-0 truncate ${value ? "" : "text-muted-foreground"}`}>{value || (en ? "Choose" : "Chọn")}</span><ChevronDown className="ml-auto" /></Button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="h-[80dvh] flex flex-col"><SheetHeader><SheetTitle>{label}</SheetTitle></SheetHeader>
      <Input aria-label={en ? "Search" : "Tìm kiếm"} placeholder={en ? "Search" : "Tìm kiếm"} value={search} onChange={e => setSearch(e.target.value)} />
      <div className="overflow-y-auto flex-1 mt-3" role="group" aria-label={label}>
        {rows.map(r => <Button key={r.code} type="button" variant="ghost" aria-pressed={r.name === value} className="w-full justify-start min-h-12 h-auto" onClick={() => { onPick(r); setOpen(false); setSearch(""); }}><span className="min-w-0 whitespace-normal text-left">{r.name}</span></Button>)}
        {!rows.length && <p className="text-muted-foreground p-3">{loading ? (en ? "Searching…" : "Đang tìm…") : empty}</p>}
      </div>
      <p className="text-xs text-muted-foreground pt-2">© OpenStreetMap (ODbL) · countries-states-cities-database (ODbL) · Việt Nam: HuyChuong/vietnam-administrative-units, open-admin-data (CC BY 4.0)</p>
    </SheetContent></Sheet>
  </>;
}

/** Province/state picker: static per-country list loaded on demand. */
export function ProvinceSelect({ country, language, ...p }: Omit<Props, "disabled"> & { country: string; language: string }) {
  const [search, setSearch] = useState("");
  const q = useQuery({ queryKey: ["geo-regions", country], queryFn: () => loadRegions(country), enabled: !!country, staleTime: Infinity });
  const rows = searchRegions(q.data ?? [], search, language).map((r: Region) => ({ code: r.c, name: regionName(r, language), latitude: r.la, longitude: r.lo }));
  return <AreaSheet {...p} disabled={!country} rows={rows} search={search} setSearch={setSearch} loading={q.isLoading} empty={p.en ? "No match" : "Không tìm thấy"} />;
}

/** Ward/commune picker: full list for the chosen province (Vietnam: bundled 2025 catalog; elsewhere OpenStreetMap boundaries), search only filters. */
export function WardSelect({ country, provinceCode, language, ...p }: Omit<Props, "disabled"> & { country: string; provinceCode: string; language: string }) {
  const [search, setSearch] = useState(""), list = useServerFn(listLocalities);
  const q = useQuery({ queryKey: ["geo-wards", provinceCode, language], enabled: !!provinceCode, staleTime: Infinity, retry: false,
    queryFn: async (): Promise<AreaPick[] | null> => {
      if (country === "VN") { const r = await fetch(`/geo/wards/VN/${provinceCode}.json`); if (r.ok) return ((await r.json()) as Region[]).map(w => ({ code: w.c, name: w.n, latitude: w.la, longitude: w.lo })); }
      return list({ data: { province_code: provinceCode, language: language === "en" ? "en" : "vi" } });
    } });
  const f = foldArea(search), rows = (q.data ?? []).filter(r => !f || foldArea(r.name).includes(f)).sort((a, b) => a.name.localeCompare(b.name, language));
  const empty = q.data === null ? (p.en ? "List unavailable right now, try again later" : "Chưa tải được danh sách, thử lại sau") : (p.en ? "No match" : "Không tìm thấy");
  return <AreaSheet {...p} disabled={!provinceCode} rows={rows} search={search} setSearch={setSearch} loading={q.isLoading} empty={empty} />;
}
