// Map looks shared by Recon and Cast. The lakes and outlines always come from
// USGS; only the picture underneath changes.
//  - friendly: the standard OpenStreetMap street map, in its normal bright colors
//    (parks green, water blue). Free, no key. (CARTO's lighter style now needs a
//    paid key: it stamps "API KEY REQUIRED" on every tile.) If the app grows,
//    move to a hosted tile service per OpenStreetMap's tile usage policy.
//  - satellite: USGS National Map imagery (public domain, U.S.). No street
//    names; the pins carry the water names.
//  - dark: the original OpenStreetMap map, darkened to match the app.

export type MapStyle = 'friendly' | 'satellite' | 'dark';
const KEY = 'novacast_map_style';

export function readMapStyle(): MapStyle {
  try { const v = localStorage.getItem(KEY); return v === 'satellite' || v === 'dark' ? v : 'friendly'; } catch { return 'friendly'; }
}
export function saveMapStyle(s: MapStyle) { try { localStorage.setItem(KEY, s); } catch { /* ignore */ } }

export const MAP_STYLE_LABEL: Record<MapStyle, string> = { friendly: 'Map', satellite: 'Satellite', dark: 'Dark' };

/** Adds the base layers for a style to a Leaflet map and returns them (to remove later). */
export function addBaseLayers(L: any, map: any, style: MapStyle): any[] {
  const osm = (extra: Record<string, unknown> = {}) => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', ...extra,
  });
  if (style === 'satellite') {
    return [L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, maxNativeZoom: 16, attribution: 'Imagery: USGS The National Map',
    }).addTo(map)];
  }
  if (style === 'dark') return [osm({ className: 'recon-tiles' }).addTo(map)];
  return [osm().addTo(map)];
}

/** Water colors that read well on each map. */
export function waterColors(style: MapStyle) {
  if (style === 'satellite') return { line: '#7FDBFF', fill: '#7FDBFF', fillOpacity: 0.18, stream: '#7FDBFF' };
  if (style === 'dark') return { line: '#38BDF8', fill: '#38BDF8', fillOpacity: 0.4, stream: '#5EC8F2' };
  return { line: '#1E7FD8', fill: '#4FA9F0', fillOpacity: 0.28, stream: '#1E7FD8' };
}

/** Plain-language size: "small pond", "big lake", plus football fields for scale. */
export function sizeWords(acres: number | null | undefined, kind: string): string {
  if (typeof acres !== 'number' || acres <= 0) return kind;
  const fields = acres / 1.32; // an American football field with end zones ≈ 1.32 acres
  const k = kind.toLowerCase();
  const label = acres < 1 ? 'tiny pond' : acres < 5 ? 'small pond' : acres < 20 ? (k === 'pond' ? 'pond' : 'small lake') : acres < 150 ? 'lake' : 'big lake';
  const fieldsTxt = fields < 1.5 ? 'about 1 football field' : fields < 60 ? `about ${Math.round(fields)} football fields` : '';
  return fieldsTxt ? `${label} · ${fieldsTxt}` : label;
}
