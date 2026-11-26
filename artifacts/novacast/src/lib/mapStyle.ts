// Map looks shared by Recon and Cast. The lakes and outlines always come from
// USGS; only the picture underneath changes.
//  - friendly (default): a Google-like street map (OpenFreeMap Liberty), over the
//    standard OpenStreetMap map as the instant backup. Bright colors
//    (parks green, water blue). Free, no key. (CARTO's lighter style now needs a
//    paid key: it stamps "API KEY REQUIRED" on every tile.) If the app grows,
//    move to a hosted tile service per OpenStreetMap's tile usage policy.
//  - satellite: USGS National Map imagery (public domain, U.S.) with street and
//    place names from OpenFreeMap (free, no key) drawn on top.
//  - dark: the original OpenStreetMap map, darkened to match the app.

export type MapStyle = 'friendly' | 'satellite' | 'dark';
const KEY = 'novacast_map_style';

export function readMapStyle(): MapStyle {
  try { const v = localStorage.getItem(KEY); return v === 'satellite' || v === 'dark' ? v : 'friendly'; } catch { return 'friendly'; }
}
export function saveMapStyle(s: MapStyle) { try { localStorage.setItem(KEY, s); } catch { /* ignore */ } }

export const MAP_STYLE_LABEL: Record<MapStyle, string> = { friendly: 'Map', satellite: 'Satellite', dark: 'Dark' };

const OFM_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
let labelStyle: Promise<any> | null = null;

/**
 * Street and place names (plus main roads) for the satellite photos: the free
 * OpenFreeMap "Liberty" style (OpenStreetMap data, no key), cut down to just
 * roads and labels and recolored to read on top of a photo.
 */
function satelliteLabelStyle(): Promise<any> {
  if (!labelStyle) {
    labelStyle = fetch(OFM_STYLE).then(r => { if (!r.ok) throw new Error('style'); return r.json(); }).then((st: any) => {
      const roads = /^(road|bridge)_(motorway|trunk_primary|secondary_tertiary)$/;
      const layers = (st.layers as any[]).filter(l =>
        (l.type === 'line' && roads.test(l.id)) ||
        (l.type === 'symbol' && !/^poi_|one_way|airport/.test(l.id)),
      ).map(l => {
        if (l.type === 'line') {
          const major = /motorway|trunk/.test(l.id);
          return { ...l, paint: { ...l.paint, 'line-color': major ? '#F2A33A' : '#F5D76E', 'line-opacity': major ? 0.85 : 0.6 } };
        }
        const isShield = !!l.layout?.['icon-image'] && /shield/.test(l.id);
        // Street names a little sooner than on the plain map (the photo has no other way to read streets).
        const earlier = l.id === 'highway-name-major' ? { minzoom: 10 } : l.id === 'highway-name-minor' ? { minzoom: 12.5 } : l.id === 'highway-name-path' ? { minzoom: 14 } : {};
        return isShield ? l : {
          ...l, ...earlier,
          paint: { ...l.paint, 'text-color': '#FFFFFF', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.6 },
        };
      });
      return { ...st, layers };
    }).catch(e => { labelStyle = null; throw e; });
  }
  return labelStyle;
}

/** Loads the vector-map library once (only when a look needs it). Fails on phones without WebGL. */
let glLib: Promise<any> | null = null;
function loadGl(): Promise<any> {
  if (!glLib) {
    glLib = (async () => {
      const c = document.createElement('canvas');
      if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('no webgl');
      const [ml, , worker] = await Promise.all([
        import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl.css'),
        // maplibre's background worker, bundled into one file by Vite.
        import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
      ]);
      const lib = (ml as any).default ?? ml;
      lib.setWorkerUrl?.((worker as any).default);
      (window as any).maplibregl = lib;
      return lib;
    })().catch(e => { glLib = null; throw e; });
  }
  return glLib;
}

/** Adds the base layers for a style to a Leaflet map and returns them (to remove later). */
export function addBaseLayers(L: any, map: any, style: MapStyle): any[] {
  const osm = (extra: Record<string, unknown> = {}) => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', ...extra,
  });
  if (style === 'satellite') {
    const layers: any[] = [L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, maxNativeZoom: 16, attribution: 'Imagery: USGS The National Map',
    }).addTo(map)];
    (layers as any).alive = true;
    // Names on top, loaded only when Satellite is on. If they can't load, the photos still show.
    Promise.all([satelliteLabelStyle(), loadGl()]).then(async ([st]) => {
      const { maplibreGL } = await import('@maplibre/maplibre-gl-leaflet');
      if (!(layers as any).alive || !map._loaded) return;
      if (!map.getPane('labels')) { const p = map.createPane('labels'); p.style.zIndex = '450'; p.style.pointerEvents = 'none'; }
      const gl = maplibreGL({ style: st, pane: 'labels', interactive: false, attribution: '&copy; OpenFreeMap &copy; OpenStreetMap' } as any).addTo(map);
      layers.push(gl);
    }).catch(() => { /* photos only */ });
    return layers;
  }
  if (style === 'dark') return [osm({ className: 'recon-tiles' }).addTo(map)];
  // Map: a clean, Google-like street map (OpenFreeMap "Liberty": street names,
  // parks, water) drawn on top of the plain OpenStreetMap map, which shows
  // right away and stays as the backup if the phone can't draw the nicer one.
  const layers: any[] = [osm().addTo(map)];
  (layers as any).alive = true;
  loadGl().then(async (lib) => {
    const st = await fetch(OFM_STYLE).then(r => { if (!r.ok) throw new Error('style'); return r.json(); });
    const { maplibreGL } = await import('@maplibre/maplibre-gl-leaflet');
    if (!(layers as any).alive || !map._loaded) return;
    void lib;
    // Names a step sooner, so you can see where you are when zoomed out.
    st.layers = st.layers.map((l: any) => l.id === 'highway-name-major' ? { ...l, minzoom: 10 } : l.id === 'highway-name-minor' ? { ...l, minzoom: 13 } : l);
    const gl = maplibreGL({ style: st, interactive: false, attribution: '&copy; OpenFreeMap &copy; OpenStreetMap' } as any).addTo(map);
    layers.push(gl);
  }).catch(() => { /* plain OpenStreetMap stays */ });
  return layers;
}

/** Removes what addBaseLayers added (including names that are still loading). */
export function removeBaseLayers(layers: any[]) {
  (layers as any).alive = false;
  layers.forEach(l => { try { l.remove(); } catch { /* already gone */ } });
}

/** A small satellite photo centered on a water (USGS imagery, public domain), for list cards. */
export function satThumb(lat: number, lon: number, acres: number | null | undefined, w = 320, h = 200): string {
  const a = typeof acres === 'number' && acres > 0 ? acres : 1;
  // Half-width of the picture in meters: enough to show the whole water and a bit of shore.
  const half = Math.min(2500, Math.max(110, Math.sqrt(a * 4047) * 0.9));
  const dLat = (half * h / w) / 111320;
  const dLon = half / (111320 * Math.cos(lat * Math.PI / 180));
  const bbox = [lon - dLon, lat - dLat, lon + dLon, lat + dLat].map(v => v.toFixed(5)).join(',');
  return `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?bbox=${bbox}&bboxSR=4326&imageSR=3857&size=${w},${h}&format=jpg&f=image`;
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
