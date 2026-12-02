import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { HomePosition } from "@/lib/mekong/home-discovery";
import { startHomeLocation } from "@/lib/mekong/home-location";
const Context = createContext<{ position: HomePosition | null; locating: boolean; locate: () => void; clear: () => void; updateHomePosition: (point: HomePosition | null) => void }>({ position: null, locating: false, locate: () => {}, clear: () => {}, updateHomePosition: () => {} });
// Current coordinates are transient; browsing destinations live in validated URL search.
export function DiscoveryLocationProvider({ children }: { children: ReactNode }) {
 const uiCopy = useUiCopy();

  const [position, setPosition] = useState<HomePosition | null>(null), [locating, setLocating] = useState(false);
  useEffect(() => { if (!position) return; const timeout = setTimeout(() => setPosition(null), 2 * 3600000); return () => clearTimeout(timeout); }, [position]);
  function locate() {
    if (!navigator.geolocation) { toast.error(uiCopy.u_8741d1eeba); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(p => { setPosition({ latitude: p.coords.latitude, longitude: p.coords.longitude }); setLocating(false); }, () => { setLocating(false); toast.error(uiCopy.u_d0fadf7248); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  }
  return <Context.Provider value={{ position, locating, locate, clear: () => setPosition(null), updateHomePosition: setPosition }}>{children}</Context.Provider>;
}
export function useDiscoveryLocation() { return useContext(Context); }
export function useAutomaticHomeLocation() {
  const { updateHomePosition } = useDiscoveryLocation();
  useEffect(() => startHomeLocation(updateHomePosition), [updateHomePosition]);
}