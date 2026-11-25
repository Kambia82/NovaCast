// On the Bank, step 1: a small map of the picked water with the bank to start
// on highlighted (from the outline and today's wind) and a wind arrow.
// Geometry only: it can't see trees, docks or where you can walk, and says so.

import { useEffect, useRef } from 'react';
import { shoreFacing } from './data/onTheBank';
import { readMapStyle, addBaseLayers, removeBaseLayers, waterColors } from './lib/mapStyle';

interface Props {
  geometry: any;
  lat: number;
  lon: number;
  /** Bank to start on (compass degrees), if there is one to mark. */
  towardDeg?: number;
  /** Direction the wind blows FROM, if known and not calm. */
  windFromDeg?: number | null;
}

export default function BankMap({ geometry, lat, lon, towardDeg, windFromDeg }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layersRef = useRef<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await import('leaflet/dist/leaflet.css');
      const L = (await import('leaflet')).default;
      if (cancelled || !ref.current) return;
      if (mapRef.current) { removeBaseLayers(layersRef.current); mapRef.current.remove(); mapRef.current = null; }
      const map = L.map(ref.current, { zoomControl: false, attributionControl: true }).setView([lat, lon], 16);
      mapRef.current = map;
      // Same map look the angler picked in Recon (Map / Satellite / Dark).
      const style = readMapStyle();
      layersRef.current = addBaseLayers(L, map, style);
      const wc = waterColors(style);
      const outline = L.geoJSON(geometry, { style: { color: wc.line, weight: 2, fillColor: wc.fill, fillOpacity: wc.fillOpacity }, interactive: false } as any).addTo(map);
      try { map.fitBounds(outline.getBounds(), { padding: [24, 24], maxZoom: 17 }); } catch { /* point only */ }
      if (typeof towardDeg === 'number') {
        const pieces = shoreFacing(geometry, towardDeg);
        let longest: [number, number][] = [];
        for (const p of pieces) {
          L.polyline(p, { color: '#E6B45A', weight: 7, opacity: 0.95, interactive: false }).addTo(map);
          if (p.length > longest.length) longest = p;
        }
        if (longest.length) {
          const mid = longest[Math.floor(longest.length / 2)];
          L.marker(mid, {
            interactive: false,
            icon: L.divIcon({ className: '', html: '<div class="bank-start">Start here</div>', iconSize: [80, 22], iconAnchor: [40, 30] }),
          }).addTo(map);
        }
      }
      // Where the angler is, if the phone already knows (no new prompt).
      navigator.geolocation?.getCurrentPosition(pos => {
        if (cancelled || !mapRef.current) return;
        L.marker([pos.coords.latitude, pos.coords.longitude], {
          interactive: false,
          icon: L.divIcon({ className: '', html: '<div class="recon-me"><div class="recon-me-dot"></div></div>', iconSize: [22, 22], iconAnchor: [11, 11] }),
        }).addTo(mapRef.current);
      }, () => { /* no dot */ }, { maximumAge: 120000, timeout: 8000 });
    })();
    return () => { cancelled = true; removeBaseLayers(layersRef.current); if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
  }, [geometry, lat, lon, towardDeg]);

  const blowsToward = typeof windFromDeg === 'number' ? (windFromDeg + 180) % 360 : null;
  return (
    <div className="relative mt-3 rounded-xl overflow-hidden border border-[#1A3346]">
      <div ref={ref} className={`recon-map ${readMapStyle() === 'dark' ? 'bg-[#060b10]' : 'light'} h-[210px] w-full`} aria-label="Map of this water with the bank to start on" />
      {blowsToward !== null && (
        <div className="absolute top-2 left-2 z-[500] bg-[rgba(6,11,16,0.85)] border border-[#1A3346] rounded-lg px-2 py-1 flex items-center gap-1.5 text-[10px] text-[#A8C8D8]">
          <span style={{ display: 'inline-block', transform: `rotate(${blowsToward}deg)`, fontSize: 14, lineHeight: 1 }}>↑</span> wind
        </div>
      )}
      <div className="absolute top-2 right-2 z-[500] bg-[rgba(6,11,16,0.85)] border border-[#1A3346] rounded-lg px-2 py-1 text-[10px] text-[#A8C8D8]">N ↑</div>
    </div>
  );
}
