import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Point } from "@/lib/mekong/place-links";
export default function BusinessPinMap({ point, onChange, zoom }: { point: Point | null; onChange: (point: Point) => void; zoom?: number | undefined }) {
 const uiCopy = useUiCopy();

  const container = useRef<HTMLDivElement>(null), map = useRef<LeafletMap | null>(null), marker = useRef<Marker | null>(null), callback = useRef(onChange);
  callback.current = onChange;
  useEffect(() => {
    let active = true;
    void import("leaflet").then(({ default: L }) => {
      if (!active || !container.current) return;
      const instance = L.map(container.current).setView(point ? [point.latitude, point.longitude] : [15, 10], point ? 17 : 2);
      map.current = instance;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>', maxZoom: 19 }).addTo(instance);
      const set = (lat: number, lng: number) => {
        const longitude = ((lng + 180) % 360 + 360) % 360 - 180;
        if (!marker.current) {
          marker.current = L.marker([lat, longitude], { draggable: true, icon: L.divIcon({ className: "map-pin", iconSize: [20, 20] }) }).addTo(instance);
          marker.current.on("dragend", () => { const location = marker.current?.getLatLng(); if (location) callback.current({ latitude: location.lat, longitude: location.lng }); });
        } else marker.current.setLatLng([lat, longitude]);
        callback.current({ latitude: lat, longitude });
      };
      if (point) {
        marker.current = L.marker([point.latitude, point.longitude], { draggable: true, icon: L.divIcon({ className: "map-pin", iconSize: [20, 20] }) }).addTo(instance);
        marker.current.on("dragend", () => { const location = marker.current?.getLatLng(); if (location) callback.current({ latitude: location.lat, longitude: location.lng }); });
      }
      instance.on("click", event => set(event.latlng.lat, event.latlng.lng));
    });
    return () => { active = false; map.current?.remove(); map.current = null; marker.current = null; };
  }, []);
  useEffect(() => {
    if (!point || !map.current) return;
    if (marker.current) { marker.current.setLatLng([point.latitude, point.longitude]); if (zoom) map.current.setView([point.latitude, point.longitude], zoom); else map.current.panTo([point.latitude, point.longitude]); return; }
    let active=true;
    void import("leaflet").then(({default:L})=>{
      if(!active||!map.current||marker.current)return;
      marker.current=L.marker([point.latitude,point.longitude],{draggable:true,icon:L.divIcon({className:"map-pin",iconSize:[20,20]})}).addTo(map.current);
      marker.current.on("dragend",()=>{const location=marker.current?.getLatLng();if(location)callback.current({latitude:location.lat,longitude:location.lng});});
      map.current.setView([point.latitude,point.longitude],zoom??17);
    });return()=>{active=false;};
  }, [point, zoom]);
  return <div className="business-entrance-map"><div ref={container} aria-label={uiCopy.u_d7d8180ec2} /></div>;
}