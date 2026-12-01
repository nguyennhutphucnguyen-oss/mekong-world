import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { countryName } from "@/lib/mekong/countries";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Place } from "@/lib/mekong/queries";
export default function MekongMap({ places, origin=null }: { places: Place[]; origin?:{latitude:number;longitude:number}|null }) {
 const uiCopy = useUiCopy();

  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current,{zoomControl:false}).setView(origin?[origin.latitude,origin.longitude]:[15,10], origin?12:2);
    L.control.zoom({position:"bottomright"}).addTo(map);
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
      const location=document.createElement("p");location.textContent=`${place.city}, ${countryName(place.country_code)}`;popup.append(location);
      const link=document.createElement("a");link.href=`/places/${place.id}`;link.textContent="View place →";popup.append(link);
      const directions=document.createElement("a");directions.href=`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}${origin?`&origin=${origin.latitude},${origin.longitude}`:""}`;directions.textContent="Directions ↗";directions.target="_blank";directions.rel="noopener noreferrer";popup.append(document.createElement("br"),directions);
      L.marker(point, { icon: L.divIcon({ className: "map-pin", iconSize: [20, 20] }) })
        .addTo(map)
        .bindPopup(popup);
    }
    if(origin)L.marker([origin.latitude,origin.longitude],{icon:L.divIcon({className:"map-current-location",iconSize:[22,22]})}).addTo(map).bindTooltip("Current consented location");
    if (points.length) map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
    return () => {
      map.remove();
    };
  }, [places,origin]);
  return <div className="map-frame"><div ref={ref} className="h-full w-full" aria-label={uiCopy.u_ba84fb6d37} /></div>;
}
