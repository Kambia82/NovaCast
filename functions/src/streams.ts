// Named rivers and creeks near a point, from the USGS National Hydrography
// Dataset (NHDPlus flowlines on the national map). Trout especially live in
// rivers and cold streams, which the lake/pond search never returned.
//
// One query (named flowlines within the radius, simplified geometry), then
// grouped by name: closest point to the angler, length inside the radius,
// largest stream order, and the line itself for the map.

import { distanceMiles } from './discovery';

const NHD = 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer';
let layerId: number | null = null;

async function getJson(url: string, ms: number): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`upstream_${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function flowlineLayer(): Promise<number> {
  if (layerId !== null) return layerId;
  const dir = await getJson(`${NHD}?f=json`, 15000);
  const hit = (dir.layers ?? []).find((l: any) => /^flowline\s*-\s*small scale$/i.test(l.name ?? ''));
  if (!hit) throw new Error('flowline_layer_not_found');
  layerId = hit.id as number;
  return layerId;
}

export interface NearbyStream {
  name: string;
  kind: 'River' | 'Creek';
  streamOrder: number;
  lengthMi: number;
  lat: number;
  lon: number;
  distanceMi: number;
  geometry: { type: 'MultiLineString'; coordinates: [number, number][][] };
}

const MAX_STREAMS = 30;
const MAX_POINTS_PER_STREAM = 600;

export async function queryNearbyStreams(lat: number, lon: number, radiusMeters: number): Promise<NearbyStream[]> {
  const id = await flowlineLayer();
  const params = new URLSearchParams({
    geometry: `${lon},${lat}`, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
    distance: String(Math.round(radiusMeters)), units: 'esriSRUnit_Meter',
    where: "GNIS_NAME IS NOT NULL AND GNIS_NAME <> ' '",
    outFields: 'GNIS_NAME,StreamOrde,LENGTHKM', returnGeometry: 'true', outSR: '4326',
    maxAllowableOffset: '0.0004', geometryPrecision: '5', resultRecordCount: '2000', f: 'json',
  });
  const data = await getJson(`${NHD}/${id}/query?${params}`, 30000);
  const groups = new Map<string, { order: number; km: number; paths: [number, number][][]; best: { d: number; lat: number; lon: number } }>();
  for (const f of data.features ?? []) {
    const a = f.attributes ?? {};
    const name = String(a.GNIS_NAME ?? '').trim();
    if (!name) continue;
    const g = groups.get(name) ?? { order: 0, km: 0, paths: [], best: { d: Infinity, lat: 0, lon: 0 } };
    g.order = Math.max(g.order, Number(a.StreamOrde) || 0);
    g.km += Number(a.LENGTHKM) || 0;
    for (const path of f.geometry?.paths ?? []) {
      const pts = (path as number[][]).map(p => [p[0], p[1]] as [number, number]);
      g.paths.push(pts);
      for (const [x, y] of pts) {
        const d = distanceMiles(lat, lon, y, x);
        if (d < g.best.d) g.best = { d, lat: y, lon: x };
      }
    }
    groups.set(name, g);
  }
  const streams: NearbyStream[] = [];
  for (const [name, g] of groups) {
    if (!Number.isFinite(g.best.d)) continue;
    // Keep the map light: thin out very long streams.
    const total = g.paths.reduce((n, p) => n + p.length, 0);
    const step = Math.max(1, Math.ceil(total / MAX_POINTS_PER_STREAM));
    const coords = g.paths.map(p => p.filter((_, i) => i % step === 0 || i === p.length - 1)).filter(p => p.length > 1);
    streams.push({
      name,
      kind: /\briver\b/i.test(name) || g.order >= 6 ? 'River' : 'Creek',
      streamOrder: g.order,
      lengthMi: Math.round(g.km * 0.621371 * 10) / 10,
      lat: g.best.lat, lon: g.best.lon, distanceMi: g.best.d,
      geometry: { type: 'MultiLineString', coordinates: coords },
    });
  }
  // Rivers always make the list; then the closest creeks.
  streams.sort((a, b) => a.distanceMi - b.distanceMi);
  const rivers = streams.filter(s => s.kind === 'River');
  const creeks = streams.filter(s => s.kind === 'Creek').slice(0, Math.max(0, MAX_STREAMS - rivers.length));
  return [...rivers, ...creeks].sort((a, b) => a.distanceMi - b.distanceMi);
}
