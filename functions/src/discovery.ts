// Runtime discovery of the USGS 3DHP Waterbody layer, and the spatial query
// against it. Nothing here hard-codes a layer ID or assumes exact field
// names — the FeatureServer's own layer directory and field metadata are
// read at request time (and cached in memory for the life of this function
// instance) so this keeps working if USGS renumbers or renames fields.

export type WaterSource = '3dhp' | 'nhd';

async function fetchJson(url: string, timeoutMs: number): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      const err: any = new Error(`upstream_${res.status}`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}


// Two USGS services with the same kind of data. 3DHP is the newer one and
// the primary; the older National Hydrography Dataset (NHD, high resolution)
// is the backup for when 3DHP is slow (it took 44-90 s per query on
// 2026-11-16 while NHD answered in under a second).
const SOURCES: Record<WaterSource, { base: string; match: (l: any) => boolean }> = {
  '3dhp': {
    base: 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer',
    match: (l) => /waterbody/i.test(l.name) && l.geometryType === 'esriGeometryPolygon',
  },
  nhd: {
    base: 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer',
    // MapServer layer lists don't always carry geometryType; the large-scale
    // waterbody layer is the high-resolution one (includes small ponds).
    match: (l) => /^waterbody\s*-\s*large scale$/i.test(l.name),
  },
};

interface WaterbodyLayer {
  id: number;
  fields: string[];
}

const cachedLayers: Partial<Record<WaterSource, { layer: WaterbodyLayer; at: number }>> = {};
const LAYER_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12h: cheap insurance against USGS restructuring the service without a redeploy

export async function discoverWaterbodyLayer(source: WaterSource = '3dhp'): Promise<WaterbodyLayer> {
  const hit = cachedLayers[source];
  if (hit && Date.now() - hit.at < LAYER_CACHE_TTL_MS) return hit.layer;
  const { base, match: isWaterbody } = SOURCES[source];

  const dir = await fetchJson(`${base}?f=json`, 10000);
  const candidates: any[] = [...(dir.layers ?? []), ...(dir.tables ?? [])];
  const match = candidates.find((l) => typeof l.name === 'string' && isWaterbody(l));
  if (!match) {
    throw new Error('waterbody_layer_not_found');
  }

  const meta = await fetchJson(`${base}/${match.id}?f=json`, 10000);
  const fields: string[] = Array.isArray(meta.fields) ? meta.fields.map((f: any) => f.name).filter(Boolean) : [];

  const layer = { id: match.id, fields };
  cachedLayers[source] = { layer, at: Date.now() };
  return layer;
}

/** NHD stores the feature type as a numeric code family (FTYPE). */
const NHD_FTYPE: Record<string, string> = {
  '390': 'LakePond', '436': 'Reservoir', '466': 'SwampMarsh', '361': 'Playa', '493': 'Estuary', '378': 'Ice Mass',
};

function pickField(fields: string[], patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const found = fields.find((f) => pattern.test(f));
    if (found) return found;
  }
  return null;
}

const toRad = (d: number) => (d * Math.PI) / 180;
export function distanceMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Outer ring of a Polygon, or the largest ring across a MultiPolygon.
function outerRing(geometry: any): [number, number][] | null {
  if (!geometry) return null;
  if (geometry.type === 'Polygon' && Array.isArray(geometry.coordinates?.[0])) {
    return geometry.coordinates[0];
  }
  if (geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)) {
    let largest: [number, number][] | null = null;
    let largestLen = 0;
    for (const poly of geometry.coordinates) {
      const ring = poly?.[0];
      if (Array.isArray(ring) && ring.length > largestLen) {
        largest = ring;
        largestLen = ring.length;
      }
    }
    return largest;
  }
  return null;
}

function centroidOf(ring: [number, number][]): [number, number] | null {
  if (!ring || ring.length === 0) return null;
  let sumLon = 0, sumLat = 0;
  for (const [lon, lat] of ring) { sumLon += lon; sumLat += lat; }
  return [sumLon / ring.length, sumLat / ring.length];
}

// Planar approximation (equirectangular projection around the ring's mean
// latitude) — accurate enough for pond/lake-scale polygons, not intended for
// anything approaching continental scale.
function approxAreaAcres(ring: [number, number][]): number | null {
  if (!ring || ring.length < 3) return null;
  const meanLat = ring.reduce((s, [, lat]) => s + lat, 0) / ring.length;
  const meanLatRad = toRad(meanLat);
  const metersPerDegLon = 111320 * Math.cos(meanLatRad);
  const metersPerDegLat = 110540;
  const pts = ring.map(([lon, lat]) => [lon * metersPerDegLon, lat * metersPerDegLat]);

  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    area += x1 * y2 - x2 * y1;
  }
  const sqMeters = Math.abs(area) / 2;
  return sqMeters / 4046.8564224; // -> acres
}

const TYPE_KEYWORDS: Array<[RegExp, string]> = [
  [/reservoir/i, 'Reservoir'],
  [/lake/i, 'Lake'],
  [/pond/i, 'Pond'],
  [/swamp|marsh/i, 'Swamp/Marsh'],
  [/estuary/i, 'Estuary'],
  [/playa/i, 'Playa'],
  [/ice ?mass/i, 'Ice Mass'],
];

function classifyType(raw: string | null | undefined): string {
  if (!raw) return 'Water';
  for (const [pattern, label] of TYPE_KEYWORDS) {
    if (pattern.test(raw)) return label;
  }
  return 'Water';
}

/** How many of the closest waters (any size) to always include. */
const NEAREST_COUNT = 25;
/** ~5 acres. Waters at least this big are included anywhere in the radius. */
const NOTABLE_MIN_SQKM = 0.02;
const MAX_RESULTS = 120;

export interface NearbyWaterFeature {
  name: string | null;
  isNamed: boolean;
  featureType: string;
  areaAcres: number | null;
  distanceMi: number | null;
  lat: number | null;
  lon: number | null;
  geometry: any;
}

export async function queryNearbyWater(lat: number, lon: number, radiusMeters: number, source: WaterSource = '3dhp'): Promise<{ features: NearbyWaterFeature[]; layerId: number; source: WaterSource }> {
  const layer = await discoverWaterbodyLayer(source);
  const base = SOURCES[source].base;
  const nameField = pickField(layer.fields, [/^gnis_?name$/i, /^name$/i, /^gnisidlabel$/i, /name/i]);
  const typeField = pickField(layer.fields, [/^ftype$/i, /^f_?type$/i, /^featuretypelabel$/i, /typelabel/i, /featuretype/i, /^type$/i]);

  const idField = pickField(layer.fields, [/^objectid$/i, /^fid$/i, /^id3dhp$/i]);
  const areaField = pickField(layer.fields, [/^areasqkm$/i, /area_?sq_?km/i]);

  const seen = new Set<string>();
  const rawFeatures: any[] = [];
  const keyOf = (f: any) => {
    const props = f.properties ?? {};
    return idField && props[idField] != null
      ? String(props[idField])
      : JSON.stringify(outerRing(f.geometry)?.[0] ?? f.id ?? Math.random());
  };
  const add = (batch: any[]) => {
    for (const f of batch) {
      const key = keyOf(f);
      if (seen.has(key)) continue;
      seen.add(key);
      rawFeatures.push(f);
    }
  };
  const query = async (ringMeters: number, where: string, limit: number) => {
    const qs = new URLSearchParams({
      f: 'geojson',
      geometry: `${lon},${lat}`,
      geometryType: 'esriGeometryPoint',
      inSR: '4326',
      outSR: '4326',
      spatialRel: 'esriSpatialRelIntersects',
      distance: String(ringMeters),
      units: 'esriSRUnit_Meter',
      where,
      outFields: '*',
      returnGeometry: 'true',
      maxAllowableOffset: '0.00005', // ~5 m simplification keeps payloads small
      resultRecordCount: String(limit),
    });
    // USGS can be slow (34 s for a count query on 2026-11-16); give each query room.
    const geojson = await fetchJson(`${base}/${layer.id}/query?${qs.toString()}`, 30000);
    return Array.isArray(geojson.features) ? geojson.features : [];
  };

  // 1) The closest water of any size, searching outward in rings so the nearest
  //    always come back (one big query returns an arbitrary subset).
  // The "notable lakes" query (step 2) starts now, in parallel with the rings.
  const notableWhere: string[] = [];
  if (nameField) notableWhere.push(`${nameField} IS NOT NULL`);
  if (areaField) notableWhere.push(`${areaField} >= ${NOTABLE_MIN_SQKM}`);
  const notableP: Promise<any[]> = notableWhere.length
    ? query(radiusMeters, notableWhere.join(' OR '), 200).catch(() => [])
    : Promise.resolve([]);

  // City-park lakes (step 3) also start now.
  const smallP = smallScaleWater(lat, lon).catch(() => [] as NearbyWaterFeature[]);

  const ringsMeters = [3000, 8000, radiusMeters].filter((r, i, a) => r <= radiusMeters && a.indexOf(r) === i);
  for (const ringMeters of ringsMeters) {
    add(await query(ringMeters, '1=1', 100));
    if (rawFeatures.length >= NEAREST_COUNT) break;
  }

  // 2) Real fishing lakes farther out: every named water and every water of
  //    about 5+ acres in the whole radius. Without this, dozens of tiny
  //    unnamed ponds close by fill the list and the lakes people actually fish
  //    a few miles away never appear. (Real test, Murphy MO: 903 waters within
  //    15 mi, 48 named; the nearest 25 were all within 3.5 mi.)
  // Notable lakes are an addition; if that query failed, the nearest results still stand.
  add(await notableP);

  const features: NearbyWaterFeature[] = rawFeatures.map((f) => {
    const props = f.properties ?? {};
    const rawName: string | null = nameField ? (props[nameField] || null) : null;
    const typeVal: string | null = typeField ? String(props[typeField] ?? '') : null;
    const typeRaw = typeVal && NHD_FTYPE[typeVal] ? NHD_FTYPE[typeVal] : typeVal;
    const ring = outerRing(f.geometry);
    const centroid = ring ? centroidOf(ring) : null;

    return {
      name: rawName,
      isNamed: !!rawName,
      featureType: classifyType(typeRaw),
      areaAcres: ring ? approxAreaAcres(ring) : null,
      distanceMi: centroid ? distanceMiles(lat, lon, centroid[1], centroid[0]) : null,
      lat: centroid ? centroid[1] : null,
      lon: centroid ? centroid[0] : null,
      geometry: f.geometry ?? null,
    };
  })
    .filter((f) => f.geometry && f.lat !== null && f.lon !== null);

  // 3) City-park lakes: the detailed layers above miss some (e.g. the lakes in
  //    St. Louis's Forest Park), while NHD's medium-resolution layer has them.
  //    Add any of those within ~5 km that aren't already in the results.
  // Never let the park-lake lookup hold up the main answer: give it at most 4 s more.
  const extra = dedupe(await Promise.race([smallP, new Promise<NearbyWaterFeature[]>(r => setTimeout(() => r([]), 4000))]), features);

  const all = [...features, ...extra]
    .sort((a, b) => (a.distanceMi ?? Infinity) - (b.distanceMi ?? Infinity))
    .slice(0, MAX_RESULTS);

  return { features: all, layerId: layer.id, source };
}

const NHD_BASE = 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer';
let smallScaleLayerId: number | null = null;
const SMALL_SCALE_RADIUS_M = 5000;

/** Keep only waters not already in `existing` (same spot within ~250 m). */
function dedupe(candidates: NearbyWaterFeature[], existing: NearbyWaterFeature[]): NearbyWaterFeature[] {
  const out: NearbyWaterFeature[] = [];
  for (const c of candidates) {
    if (c.lat === null || c.lon === null) continue;
    const dup = [...existing, ...out].some(e => e.lat !== null && e.lon !== null && distanceMiles(c.lat!, c.lon!, e.lat, e.lon) < 0.15);
    if (!dup) out.push(c);
  }
  return out;
}

async function smallScaleWater(lat: number, lon: number): Promise<NearbyWaterFeature[]> {
  if (smallScaleLayerId === null) {
    const dir = await fetchJson(`${NHD_BASE}?f=json`, 10000);
    const hit = (dir.layers ?? []).find((l: any) => /^waterbody\s*-\s*small scale$/i.test(l.name ?? ''));
    if (!hit) return [];
    smallScaleLayerId = hit.id as number;
  }
  const qs = new URLSearchParams({
    f: 'geojson', geometry: `${lon},${lat}`, geometryType: 'esriGeometryPoint', inSR: '4326', outSR: '4326',
    spatialRel: 'esriSpatialRelIntersects', distance: String(SMALL_SCALE_RADIUS_M), units: 'esriSRUnit_Meter',
    where: '1=1', outFields: 'GNIS_NAME,FTYPE', returnGeometry: 'true', maxAllowableOffset: '0.00005', resultRecordCount: '200',
  });
  const geojson = await fetchJson(`${NHD_BASE}/${smallScaleLayerId}/query?${qs}`, 20000);
  const out: NearbyWaterFeature[] = [];
  for (const f of geojson.features ?? []) {
    const ring = outerRing(f.geometry);
    const c = ring ? centroidOf(ring) : null;
    if (!ring || !c) continue;
    const props = f.properties ?? {};
    const name = String(props.GNIS_NAME ?? props.gnis_name ?? '').trim() || null;
    const ftype = String(props.FTYPE ?? props.ftype ?? '');
    out.push({
      name, isNamed: !!name,
      featureType: classifyType(NHD_FTYPE[ftype] ?? ftype),
      areaAcres: approxAreaAcres(ring),
      distanceMi: distanceMiles(lat, lon, c[1], c[0]),
      lat: c[1], lon: c[0], geometry: f.geometry,
    });
  }
  return out;
}
