import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Place } from "@/lib/mekong/queries";
export default function MekongMap({ places }: { places: Place[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current).setView([10.3, 105.75], 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      maxZoom: 19,
    }).addTo(map);
    const points: L.LatLngTuple[] = [];
    for (const place of places) {
      if (place.latitude === null || place.longitude === null) continue;
      const point: L.LatLngTuple = [place.latitude, place.longitude];
      points.push(point);
      const popup = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = place.name;
      popup.append(title);
      L.marker(point, { icon: L.divIcon({ className: "map-pin", iconSize: [20, 20] }) })
        .addTo(map)
        .bindPopup(popup);
    }
    if (points.length) map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
    return () => {
      map.remove();
    };
  }, [places]);
  return <div ref={ref} className="map-frame" aria-label="Mekong map" />;
}
