import { lastKnownPosition } from './lib/weather';
import { readMapStyle, saveMapStyle, addBaseLayers, removeBaseLayers, satThumb, waterColors, sizeWords, MAP_STYLE_LABEL, type MapStyle } from './lib/mapStyle';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Navigation, MapPin, ChevronLeft, Search, Info, X, Fish, Star, SlidersHorizontal, Layers, Car } from 'lucide-react';
import { MySpots } from './NovaCastSpots';
import { fitFor } from './data/trip';
import { loadList, saveList, newId, spotKey, SPOTS_KEY, type SavedSpot } from './lib/localData';

interface CuratedWaterBody {
  key: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  species: string[];
  special_regs: string | null;
}
interface OsmWaterBody {
  id: string;
  name: string; lat: number; lon: number; type: string; distance: number;
  source?: WaterSrc;
  isNamed?: boolean;
  areaAcres?: number | null;
  geometry?: any;
  /** Pond / Lake / Reservoir / River / Marsh — used for labels and for "where to set up" tips. */
  kind: string;
  /** Where the displayed name came from. 'none' = no name in any source we checked. */
  nameSource: 'curated' | 'usgs' | 'osm' | 'none';
  curatedKey?: string | null;
  /** Rivers and creeks: a line, not an outline. lengthMi = how much of it is within the search radius. */
  isStream?: boolean;
  lengthMi?: number;
  /** A spot the angler tapped on the map (water the map data doesn't list). */
  picked?: boolean;
}

type FishKey = 'bass' | 'bluegill' | 'crappie' | 'catfish' | 'trout' | 'smallmouth';
const FISH_CHIPS: [FishKey, string][] = [['bass', 'Bass'], ['bluegill', 'Bluegill'], ['crappie', 'Crappie'], ['catfish', 'Catfish'], ['trout', 'Trout'], ['smallmouth', 'Smallmouth']];

/** Small icons for pins: a drop for ponds, waves for lakes, a wavy line for rivers/creeks. */
function pinSvg(kind: string): string {
  const k = (kind || '').toLowerCase();
  if (/river|creek|stream/.test(k)) return '<svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"><path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 16c3-3 6 3 9 0s6 3 9 0"/></svg>';
  if (/pond|water/.test(k)) return '<svg viewBox="0 0 24 24" fill="#ffffff"><path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z"/></svg>';
  return '<svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"><path d="M3 10c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/></svg>';
}

/** What Recon hands to the rest of the app when the angler taps "Fish Here". */
export interface SelectedWater {
  name: string;
  lat: number;
  lon: number;
  kind: string;
  areaAcres: number | null;
  curatedKey: string | null;
  source: string;
  /** Outline (or line, for a river) from the map data, for On the Bank's map. */
  geometry?: any;
  /** Quick USGS PAD-US public-land answer, if Recon checked it. */
  access?: 'public' | 'limited' | 'closed' | 'unknown';
}

/** Short access words for badges. */
export const ACCESS_WORDS: Record<string, string> = { public: 'Public land (USGS)', limited: 'Limited access', closed: 'Closed / private', unknown: 'Access unknown' };

interface Props {
  onBack: () => void;
  waterBodies: CuratedWaterBody[];
  onFishHere: (water: SelectedWater) => void;
  /** Angler tapped Directions: remember this as today's water. */
  onGoing?: (water: SelectedWater) => void;
  /** Open with the list showing rivers & creeks (e.g. from a trout plan). */
  startOnStreams?: boolean;
  /** Planning ahead lives in Recon: the Trip Planner and "Plan for a day" (Game Plan questions). */
  onPlanTrip?: () => void;
  onPlanDay?: () => void;
  /** Opened from the home "Drive" tile: start straight in Drive mode. */
  startInDrive?: boolean;
}

type ReconState = 'gate' | 'locating' | 'map' | 'manual';
type WaterSrc = 'osm' | '3dhp' | 'nhd';

// Honest provenance labels — assigned from where each result actually came from.
const SOURCE_LABEL: Record<WaterSrc, string> = {
  '3dhp': 'USGS 3DHP',
  nhd: 'USGS NHD',
  osm: 'OpenStreetMap',
};
const sourceBadge = (w: { source?: WaterSrc; picked?: boolean }, curated: boolean) => {
  if (w.picked) return 'Picked on the map';
  const parts: string[] = [];
  if (curated) parts.push('FishINtuition database');
  if (w.source) parts.push(SOURCE_LABEL[w.source]);
  return parts.join(' + ') || 'Map data';
};
const ACCESS_NOTE = 'Public access not confirmed. Check signs, property lines, and local or HOA rules before you fish.';

/** Plain-language kind of water from the source's type label and the measured size. */
function kindOf(type: string, acres: number | null | undefined): string {
  const t = (type || '').toLowerCase();
  if (/river|stream|creek|canal|ditch|riverbank/.test(t)) return 'River';
  if (/reservoir/.test(t)) return 'Reservoir';
  if (/swamp|marsh|wetland/.test(t)) return 'Marsh';
  if (typeof acres === 'number' && acres > 0 && acres < 10) return 'Pond';
  return 'Lake';
}

function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** GeoJSON Polygon / MultiPolygon (outer rings) contains the point. */
function pointInGeometry(lat: number, lon: number, geom: any): boolean {
  if (!geom || !Array.isArray(geom.coordinates)) return false;
  if (geom.type === 'Polygon') return pointInRing(lon, lat, geom.coordinates[0] ?? []);
  if (geom.type === 'MultiPolygon') return geom.coordinates.some((poly: number[][][]) => pointInRing(lon, lat, poly[0] ?? []));
  return false;
}

/** Unnamed water under 1 acre: kept on the map, folded away in the list so real lakes aren't buried. */
const isSmallPond = (w: { nameSource: string; areaAcres?: number | null }) =>
  w.nameSource === 'none' && typeof w.areaAcres === 'number' && w.areaAcres < 1;

/** Google's own page for the place (photos, reviews). Free link-out: no API, nothing copied into NovaCast. */
function googlePlaceUrl(name: string | null, lat: number, lon: number): string {
  const q = name ? name : `${lat},${lon}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export interface AccessInfo {
  /** Public parks / conservation areas the water sits inside (from OpenStreetMap). */
  areas: { name: string; kind: string; operator: string | null; isPrivate: boolean; restricted?: boolean }[];
  /** Fishing facilities close to the water. */
  facilities: string[];
  /** Where the answer came from, for the small print. */
  sources: string[];
  /** Public land within about half a mile (not necessarily this water). */
  nearbyLand?: string[];
  /** OpenStreetMap part still loading. */
  osmPending?: boolean;
}

// USGS Protected Areas Database (PAD-US): public lands nationwide, answered in
// about half a second and reachable straight from the phone.
const PADUS_URL = 'https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/Public_Access/FeatureServer/0/query';
const PADUS_KIND: Record<string, string> = {
  SP: 'State park', LP: 'Local park', SCA: 'Conservation area', SREC: 'State recreation area', LREC: 'Recreation area',
  NWR: 'National wildlife refuge', NF: 'National forest', NP: 'National park', NRA: 'National recreation area',
  SW: 'State wildlife area', SHCA: 'State conservation area', LCA: 'Conservation area', LOTH: 'Public land', SOTH: 'State land',
  FOTH: 'Federal land', REC: 'Recreation area', PUB: 'Public land', ACC: 'Public access area', WA: 'Wildlife area',
};
const PADUS_MANAGER: Record<string, string> = {
  CITY: 'city', CNTY: 'county', OTHS: 'state', SDC: 'state conservation dept.', SPR: 'state parks', SFW: 'state fish & wildlife',
  USFS: 'U.S. Forest Service', FWS: 'U.S. Fish & Wildlife Service', NPS: 'National Park Service', USACE: 'U.S. Army Corps of Engineers',
  BLM: 'Bureau of Land Management', TVA: 'TVA', REG: 'regional agency', JNT: 'joint',
};
const expandAbbr = (n: string) => n.replace(/\bSp\b/, 'State Park').replace(/\bCa\b/, 'Conservation Area').replace(/\bNwr\b/, 'National Wildlife Refuge');

async function fetchPadUs(lat: number, lon: number, r: number): Promise<AccessInfo['areas'] | null> {
  const params = new URLSearchParams({
    geometry: `${lon},${lat}`, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
    distance: String(Math.round(r)), units: 'esriSRUnit_Meter',
    outFields: 'Unit_Nm,Pub_Access,Mang_Name,Des_Tp', returnGeometry: 'false', f: 'json',
  });
  try {
    const res = await fetchWithTimeout(`${PADUS_URL}?${params}`, {}, 15000);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.error) return null;
    const areas: AccessInfo['areas'] = [];
    for (const f of data.features ?? []) {
      const a = f.attributes ?? {};
      const name = expandAbbr(String(a.Unit_Nm || '').trim());
      if (!name || areas.some(x => x.name === name)) continue;
      areas.push({
        name, kind: PADUS_KIND[a.Des_Tp] || 'Public land', operator: PADUS_MANAGER[a.Mang_Name] || null,
        isPrivate: a.Pub_Access === 'XA', restricted: a.Pub_Access === 'RA',
      });
    }
    // Open access first, then restricted, then closed.
    return areas.sort((x, y) => Number(x.isPrivate) - Number(y.isPrivate) || Number(!!x.restricted) - Number(!!y.restricted));
  } catch {
    return null;
  }
}

/**
 * Is this water inside a mapped public park or conservation area, and are there
 * fishing piers / boat ramps at it? One OpenStreetMap query, only when tapped.
 * OpenStreetMap is community-mapped: helpful, not a guarantee.
 */
const accessRadius = (acres: number | null) => Math.round(Math.min(2500, Math.max(250, Math.sqrt(Math.max(acres ?? 1, 1) * 4047))));

/** Fast part: USGS PAD-US public land at the water, and within ~half a mile. */
async function fetchPadAccess(lat: number, lon: number, acres: number | null): Promise<AccessInfo | null> {
  const [at, near] = await Promise.all([
    fetchPadUs(lat, lon, Math.min(accessRadius(acres), 150)),
    fetchPadUs(lat, lon, 800),
  ]);
  if (!at) return null;
  const atNames = new Set(at.map(a => a.name.toLowerCase()));
  const nearbyLand = (near ?? []).filter(a => !atNames.has(a.name.toLowerCase()) && !a.isPrivate)
    .map(a => `${a.name} (${a.kind.toLowerCase()}${a.restricted ? ', limited access' : ''})`)
    .filter((n, i, arr) => arr.indexOf(n) === i).slice(0, 3);
  return { areas: at, facilities: [], sources: ['USGS PAD-US (public lands)'], nearbyLand, osmPending: true };
}

/** Merge the slower OpenStreetMap answer (parks, piers, ramps) into what's shown. */
function mergeOsm(info: AccessInfo, osm: { areas: AccessInfo['areas']; facilities: string[] } | null): AccessInfo {
  if (!osm) return { ...info, osmPending: false };
  const areas = [...info.areas];
  for (const a of osm.areas) if (!areas.some(x => x.name.toLowerCase() === a.name.toLowerCase())) areas.push(a);
  return { ...info, areas, facilities: osm.facilities, sources: [...info.sources, 'OpenStreetMap'], osmPending: false };
}

async function fetchOsmAccess(lat: number, lon: number, r: number): Promise<{ areas: AccessInfo['areas']; facilities: string[] } | null> {
  const near = `(around:${r},${lat},${lon})`;
  const query = `[out:json][timeout:20];
is_in(${lat},${lon})->.a;
(area.a["leisure"~"^(park|nature_reserve)$"]["name"];area.a["boundary"="protected_area"]["name"];area.a["landuse"="recreation_ground"]["name"];)->.p;
.p out tags;
(nwr["leisure"="fishing"]${near};nwr["man_made"="pier"]${near};nwr["leisure"="slipway"]${near};)->.f;
.f out tags;`;
  try {
    // Server first (more reliable from a phone); the phone's own request is the backup.
    const data = await osmViaServer('access', lat, lon, r) ?? await (await overpass(query)).json();
    const areas: AccessInfo['areas'] = [];
    const facilitySet = new Set<string>();
    for (const el of data.elements ?? []) {
      const t = el.tags ?? {};
      if (el.type === 'area') {
        const kind = t.leisure === 'nature_reserve' ? 'Nature reserve'
          : t.boundary === 'protected_area' ? 'Conservation / protected area'
          : t.landuse === 'recreation_ground' ? 'Recreation area' : 'Park';
        const isPrivate = /^(private|no|customers|members)$/.test(t.access || '');
        if (!areas.some(a => a.name === t.name)) areas.push({ name: t.name, kind, operator: t.operator || null, isPrivate });
      } else {
        if (t.leisure === 'slipway') facilitySet.add('Boat ramp');
        else if (t.man_made === 'pier') facilitySet.add(t.fishing === 'no' ? 'Pier (no fishing posted)' : 'Pier / dock');
        else if (t.leisure === 'fishing') facilitySet.add(t.access === 'private' ? 'Fishing spot (private)' : 'Marked fishing spot');
      }
    }
    return { areas, facilities: [...facilitySet] };
  } catch {
    return null;
  }
}

/** Google Maps everywhere; Apple Maps on iPhone/iPad. Both open the native app when installed. */
/** Compass bearing from one point to another, 0 = north, 90 = east. */
function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}

function directionsUrl(lat: number, lon: number, name: string): string {
  const isApple = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent);
  return isApple
    ? `https://maps.apple.com/?daddr=${lat},${lon}&q=${encodeURIComponent(name)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
}

const toRad = (d: number) => (d * Math.PI) / 180;
const calcDist = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 3959;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

async function fetchWithTimeout(url: string, options: RequestInit, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('That took too long to respond. Try again.');
    }
    throw new Error('Network error — check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
}

// OpenStreetMap's query servers are free and shared: each allows only a couple
// of requests at a time per visitor and is sometimes busy. So: one request at
// a time from this app, and fall through to a backup server when one fails.
const OSM_FN_URL = 'https://us-central1-novacast-26e4c.cloudfunctions.net/nearbyWater';
/** OpenStreetMap lookup through FishINtuition's server. null if it can't answer. */
async function osmViaServer(kind: 'access' | 'names', lat: number, lon: number, r?: number): Promise<{ elements: any[] } | null> {
  try {
    const url = `${OSM_FN_URL}?op=osm&kind=${kind}&lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}${r ? `&r=${r}` : ''}`;
    const res = await fetchWithTimeout(url, {}, 15000);
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.elements) ? data : null;
  } catch {
    return null;
  }
}

const OVERPASS_SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
let overpassQueue: Promise<unknown> = Promise.resolve();
function overpass(query: string, perServerMs = 15000): Promise<Response> {
  const run = async () => {
    let lastErr: unknown = new Error('Map data service unavailable.');
    for (const url of OVERPASS_SERVERS) {
      try {
        const res = await fetchWithTimeout(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(query)}`,
        }, perServerMs);
        if (res.ok) return res;
        lastErr = new Error(res.status === 429
          ? 'Map data service is busy right now. Try again in a moment.'
          : `Map data service returned an error (${res.status}). Try again.`);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr;
  };
  const result = overpassQueue.then(run, run);
  overpassQueue = result.catch(() => undefined);
  return result;
}

async function fetchNearbyWater(lat: number, lon: number): Promise<OsmWaterBody[]> {
  const query = `[out:json][timeout:25];(way["natural"="water"](around:24000,${lat},${lon});way["waterway"="riverbank"](around:24000,${lat},${lon});way["water"~"lake|pond|reservoir"](around:24000,${lat},${lon});relation["natural"="water"](around:24000,${lat},${lon}););out body;>;out skel qt;`;
  const res = await overpass(query, 12000);
  const data = await res.json();
  const nodes: Record<number, { lat: number; lon: number }> = {};
  data.elements.forEach((el: any) => { if (el.type === 'node' && el.lat && el.lon) nodes[el.id] = { lat: el.lat, lon: el.lon }; });
  const list: OsmWaterBody[] = [];
  data.elements.forEach((el: any) => {
    if (el.type === 'way' && el.tags && el.nodes && el.nodes.length > 0) {
      const name = el.tags.name || el.tags['name:en'] || '';
      const waterType = el.tags.water || el.tags.natural || el.tags.waterway || 'water';
      // Average of the outline's points: a point in (or near) the water, not on one edge.
      const pts = (el.nodes as number[]).map(id => nodes[id]).filter(Boolean);
      if (pts.length === 0) return;
      const cLat = pts.reduce((a, p) => a + p.lat, 0) / pts.length;
      const cLon = pts.reduce((a, p) => a + p.lon, 0) / pts.length;
      list.push({
        id: `osm-${el.id}`, name, lat: cLat, lon: cLon, type: waterType,
        distance: calcDist(lat, lon, cLat, cLon), source: 'osm',
        isNamed: !!name, kind: kindOf(waterType, null), nameSource: name ? 'osm' : 'none',
      });
    }
  });
  return list.sort((a, b) => a.distance - b.distance).slice(0, 25);
}

// NovaCast's own Cloud Function — proxies to USGS 3DHP server-side so the
// browser never depends on that service's reachability/CORS directly.
const NEARBY_WATER_FN_URL = 'https://us-central1-novacast-26e4c.cloudfunctions.net/nearbyWater';

async function fetch3DHPWater(lat: number, lon: number): Promise<OsmWaterBody[]> {
  // The server tries USGS 3DHP, then switches to USGS NHD if 3DHP is slow, so allow it time.
  const res = await fetchWithTimeout(`${NEARBY_WATER_FN_URL}?lat=${lat}&lon=${lon}`, {}, 45000);
  if (!res.ok) throw new Error(`Water-data service returned an error (${res.status}).`);
  const data = await res.json();
  const src: WaterSrc = data.source === 'nhd' ? 'nhd' : '3dhp';
  const features: any[] = Array.isArray(data.features) ? data.features : [];
  return features
    .filter(f => typeof f.lat === 'number' && typeof f.lon === 'number')
    .map((f, i) => ({
      id: `3dhp-${i}-${f.lat.toFixed(5)},${f.lon.toFixed(5)}`,
      name: f.name || '',
      kind: kindOf(f.featureType || '', typeof f.areaAcres === 'number' ? f.areaAcres : null),
      nameSource: (f.name ? 'usgs' : 'none') as OsmWaterBody['nameSource'],
      lat: f.lat,
      lon: f.lon,
      type: f.featureType || 'water',
      distance: typeof f.distanceMi === 'number' ? f.distanceMi : calcDist(lat, lon, f.lat, f.lon),
      source: src,
      isNamed: !!f.isNamed,
      areaAcres: typeof f.areaAcres === 'number' ? f.areaAcres : null,
      geometry: f.geometry ?? null,
    }));
}

/** Named rivers and creeks near a point (USGS NHD), via the nearbyWater server function. */
async function fetchStreams(lat: number, lon: number): Promise<OsmWaterBody[]> {
  try {
    const res = await fetchWithTimeout(`${NEARBY_WATER_FN_URL}?op=streams&lat=${lat}&lon=${lon}`, {}, 60000);
    if (!res.ok) return [];
    const data = await res.json();
    return (Array.isArray(data.streams) ? data.streams : [])
      .filter((s: any) => typeof s.lat === 'number' && typeof s.lon === 'number' && s.name)
      .map((s: any) => ({
        id: `stream-${s.name}`,
        name: s.name, kind: s.kind === 'River' ? 'River' : 'Creek', nameSource: 'usgs' as const,
        lat: s.lat, lon: s.lon, type: 'stream',
        distance: typeof s.distanceMi === 'number' ? s.distanceMi : calcDist(lat, lon, s.lat, s.lon),
        source: 'nhd' as WaterSrc, isNamed: true, areaAcres: null, geometry: s.geometry ?? null,
        isStream: true, lengthMi: typeof s.lengthMi === 'number' ? s.lengthMi : undefined,
      }));
  } catch {
    return [];
  }
}

/** Named water from OpenStreetMap near a point (center of each outline). Used to name USGS ponds. */
async function fetchOsmNamedWater(lat: number, lon: number): Promise<{ name: string; lat: number; lon: number }[]> {
  const a = `(around:24000,${lat},${lon})`;
  const query = `[out:json][timeout:20];(way["natural"="water"]["name"]${a};relation["natural"="water"]["name"]${a};way["water"]["name"]${a};way["waterway"="riverbank"]["name"]${a};);out tags center;`;
  let data: any = await osmViaServer('names', lat, lon);
  if (!data) {
    try { data = await (await overpass(query)).json(); } catch { return []; }
  }
  return (data.elements ?? [])
    .filter((el: any) => el.center && el.tags && (el.tags.name || el.tags['name:en']))
    .map((el: any) => ({ name: el.tags.name || el.tags['name:en'], lat: el.center.lat, lon: el.center.lon }));
}

/**
 * Where an unnamed pond is, in words people can use: "off Smizer Mill Rd, Fenton",
 * or "near Fenton, MO" when there's no road. Never just a county. Cached per spot.
 * OpenStreetMap's Nominatim allows at most 1 request per second — callers space them out.
 */
const placeCache: Record<string, string | null> = {};

// OpenStreetMap's free address lookup allows 1 request per second. Every
// lookup in this file goes through this queue so we never exceed it.
let nominatimQueue: Promise<unknown> = Promise.resolve();
function nominatim<T>(path: string, parse: (data: any) => T): Promise<T | null> {
  const run = async (): Promise<T | null> => {
    try {
      const res = await fetchWithTimeout(`https://nominatim.openstreetmap.org/${path}`, { headers: { Accept: 'application/json' } }, 10000);
      if (!res.ok) return null;
      return parse(await res.json());
    } catch {
      return null;
    } finally {
      await new Promise(r => setTimeout(r, 1100));
    }
  };
  const result = nominatimQueue.then(run, run);
  nominatimQueue = result.catch(() => undefined);
  return result;
}

// Small driveways, service lanes and paths make bad labels ("off Scheel Lane"
// when the pond is really surrounded by four neighborhood streets).
const MINOR_WAY = /^(service|track|path|footway|cycleway|bridleway|steps|pedestrian|driveway|alley)$/;

async function fetchPlaceLabel(lat: number, lon: number): Promise<string | null> {
  const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
  if (key in placeCache) return placeCache[key];
  // Zoom 16 = "nearest street", which skips most driveways and service lanes.
  const lookup = () => nominatim(`reverse?format=json&lat=${lat}&lon=${lon}&zoom=16&addressdetails=1`, (data) => {
    const a = data.address ?? {};
    const minor = data.class === 'highway' && MINOR_WAY.test(String(data.type || ''));
    const road: string | null = minor ? null : (a.road || a.residential || null);
    const place: string | null = a.neighbourhood || a.suburb || a.hamlet || a.village || a.town || a.city || null;
    const iso: string = a['ISO3166-2-lvl4'] || '';
    const state = iso.startsWith('US-') ? iso.slice(3) : '';
    if (road && place) return `off ${road}, ${place}`;
    if (road) return `off ${road}`;
    if (place) return `near ${place}${state ? `, ${state}` : ''}`;
    return ''; // looked it up: nothing usable nearby
  });
  // null = the lookup itself failed (busy or offline): try once more, and don't remember the failure.
  let found = await lookup();
  if (found === null) found = await lookup();
  if (found === null) return null;
  const label = found || null;
  placeCache[key] = label;
  return label;
}

const ABBR: [RegExp, string][] = [
  [/\bCourt\b/, 'Ct'], [/\bDrive\b/, 'Dr'], [/\bLane\b/, 'Ln'], [/\bRoad\b/, 'Rd'], [/\bStreet\b/, 'St'],
  [/\bAvenue\b/, 'Ave'], [/\bTerrace\b/, 'Ter'], [/\bParkway\b/, 'Pkwy'], [/\bBoulevard\b/, 'Blvd'],
  [/\bTrail\b/, 'Trl'], [/\bCircle\b/, 'Cir'], [/\bPlace\b/, 'Pl'],
];
const shortStreet = (n: string) => ABBR.reduce((acc, [re, to]) => acc.replace(re, to), n);

/** Outer ring of a GeoJSON Polygon / MultiPolygon as [lon, lat] points. */
function outerRingOf(geom: any): number[][] {
  if (!geom || !Array.isArray(geom.coordinates)) return [];
  if (geom.type === 'Polygon') return geom.coordinates[0] ?? [];
  if (geom.type === 'MultiPolygon') return geom.coordinates[0]?.[0] ?? [];
  return [];
}

/**
 * Streets around a pond: look up the address nearest to 4 points spread
 * around its shoreline (only when the pond is tapped; ~5 seconds).
 */
const shoreCache: Record<string, string[]> = {};
async function fetchShoreStreets(id: string, geom: any): Promise<string[]> {
  if (shoreCache[id]) return shoreCache[id];
  const ring = outerRingOf(geom);
  const pts = ring.length > 1 ? ring.slice(0, -1) : ring;
  if (pts.length === 0) return [];
  const picks = Array.from(new Set([0, 1, 2, 3].map(i => Math.floor((i * pts.length) / 4)))).map(i => pts[i]);
  const counts = new Map<string, number>();
  for (const [lon, lat] of picks) {
    const road = await nominatim(`reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`, (d) => (d.address?.road as string) || null);
    if (road) counts.set(road, (counts.get(road) ?? 0) + 1);
  }
  const streets = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => shortStreet(n)).slice(0, 4);
  shoreCache[id] = streets;
  return streets;
}
const isCached = (lat: number, lon: number) => `${lat.toFixed(4)},${lon.toFixed(4)}` in placeCache;

/** Give unnamed USGS results a name OpenStreetMap knows for the same water. Never invents names. */
function applyOsmNames(results: OsmWaterBody[], named: { name: string; lat: number; lon: number }[]): OsmWaterBody[] {
  if (named.length === 0) return results;
  return results.map(w => {
    if (w.nameSource !== 'none') return w;
    const hit = named.find(n => (w.geometry ? pointInGeometry(n.lat, n.lon, w.geometry) : false) || calcDist(w.lat, w.lon, n.lat, n.lon) < 0.08);
    return hit ? { ...w, name: hit.name, isNamed: true, nameSource: 'osm' } : w;
  });
}

// 3DHP is the primary discovery source; Overpass is a silent fallback if the
// 3DHP proxy errors or comes back empty. Each result carries its real
// `source` so the UI can label where it came from (never a guessed badge).
// Last few successful searches, per ~1 km square, so coming back to Recon in
// the same area shows results at once (and still works if the services are down).
const RECON_CACHE_KEY = 'novacast_recon_cache';
const reconCacheKey = (lat: number, lon: number) => `${lat.toFixed(2)},${lon.toFixed(2)}`;
function readReconCache(lat: number, lon: number): { at: number; results: OsmWaterBody[] } | null {
  try {
    const all = JSON.parse(localStorage.getItem(RECON_CACHE_KEY) || '{}');
    return all[reconCacheKey(lat, lon)] ?? null;
  } catch { return null; }
}
function writeReconCache(lat: number, lon: number, results: OsmWaterBody[]) {
  try {
    const all = JSON.parse(localStorage.getItem(RECON_CACHE_KEY) || '{}');
    all[reconCacheKey(lat, lon)] = { at: Date.now(), results };
    const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at);
    for (const k of keys.slice(3)) delete all[k];
    localStorage.setItem(RECON_CACHE_KEY, JSON.stringify(all));
  } catch { /* storage full or blocked: just don't cache */ }
}

async function discoverNearbyWater(lat: number, lon: number): Promise<OsmWaterBody[]> {
  let results: OsmWaterBody[] = [];
  let threeDhpFailed = false;
  try {
    results = await fetch3DHPWater(lat, lon);
  } catch {
    threeDhpFailed = true;
  }
  if (results.length === 0) {
    try {
      results = await fetchNearbyWater(lat, lon);
    } catch (osmErr) {
      if (threeDhpFailed) {
        // Both the primary and fallback source failed to be reached at all.
        throw new Error("We couldn't reach the water-data service right now. Try again in a moment.");
      }
      // 3DHP succeeded with zero results and Overpass errored — treat as zero results, not a service failure.
    }
  }
  return results;
}

/**
 * Hides a pin's name where it would sit on top of a nearer water's name.
 * Pins are added nearest first (the picked water is drawn first by z-index),
 * so the earlier label wins; tapping a pin still shows its card.
 */
function declutterLabels(markers: any[]) {
  const kept: DOMRect[] = [];
  const order = [...markers].sort((a, b) => (b.options?.zIndexOffset ?? 0) - (a.options?.zIndexOffset ?? 0));
  for (const m of order) {
    const el: HTMLElement | undefined = m.getTooltip?.()?.getElement?.();
    if (!el) continue;
    el.classList.remove('crowded');
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const hit = kept.some(k => r.left < k.right + 2 && r.right > k.left - 2 && r.top < k.bottom && r.bottom > k.top);
    if (hit) el.classList.add('crowded'); else kept.push(r);
  }
}

export default function NovaCastRecon({ onBack, waterBodies, onFishHere, onGoing, startOnStreams, onPlanTrip, onPlanDay, startInDrive }: Props) {
  const [reconState, setReconState] = useState<ReconState>('gate');
  /** What the loading screen says right now. */
  const [progress, setProgress] = useState('');
  /** Set when the list on screen came from this phone's saved copy, not a fresh search. */
  const [cachedAt, setCachedAt] = useState<number | null>(null);
  const searchId = useRef(0);
  const [userPos, setUserPos] = useState<{ lat: number; lon: number } | null>(null);
  const [nearby, setNearby] = useState<OsmWaterBody[]>([]);
  const [error, setError] = useState('');
  const [manualQuery, setManualQuery] = useState('');
  const [manualLoading, setManualLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placeLabel, setPlaceLabel] = useState<Record<string, string | null>>({});
  const [showSmall, setShowSmall] = useState(false);
  const [fishFilter, setFishFilter] = useState<FishKey[]>([]);
  const [publicOnly, setPublicOnly] = useState(false);
  const [sizeFilter, setSizeFilter] = useState<'any' | 'small' | 'mid' | 'big'>('any');
  const [maxMi, setMaxMi] = useState<number | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  /** Zoomed far out: water names are hidden so the map doesn't clutter. */
  const [labelsOff, setLabelsOff] = useState(false);
  /** Map big (list pulled down) or small (list pulled up). */
  const [mapTall, setMapTall] = useState(true);
  const sheetTouch = useRef<number | null>(null);
  const filterFramed = useRef<string | null>(null);
  const [streams, setStreams] = useState<OsmWaterBody[]>([]);
  const [listFilter, setListFilter] = useState<'all' | 'still' | 'streams'>(startOnStreams ? 'streams' : 'all');
  const streamsFor = useRef('');
  const [picked, setPicked] = useState<OsmWaterBody | null>(null);
  const [mapStyle, setMapStyleState] = useState<MapStyle>(() => readMapStyle());
  const setMapStyle = (st: MapStyle) => { setMapStyleState(st); saveMapStyle(st); };
  const baseLayers = useRef<any[]>([]);
  const styleShown = useRef<MapStyle | null>(null);
  /** Quick public-land hint for the nearest waters (USGS PAD-US), for pin colors and cards. */
  const [accessHint, setAccessHint] = useState<Record<string, 'public' | 'limited' | 'closed' | 'unknown'>>({});
  /** True after "I'm standing here": the phone's GPS no longer moves the dot until "Me". */
  const manualHere = useRef(false);
  const onMapTap = useRef<(lat: number, lon: number) => void>(() => {});
  /** Browsing the map without a search yet (no results until "Find water here"). */
  const [browsing, setBrowsing] = useState(false);
  /** A searched place that is itself a lake/river: pick it once results arrive. */
  const searchedWater = useRef<{ lat: number; lon: number; name: string } | null>(null);
  /** Best-known device position (updated as GPS improves or the angler moves); distances are measured from here. */
  const [here, setHere] = useState<{ lat: number; lon: number; acc: number } | null>(null);
  const [shoreStreets, setShoreStreets] = useState<Record<string, string[] | 'loading'>>({});
  const [access, setAccess] = useState<Record<string, AccessInfo | null | 'loading'>>({});
  // My Spots (private, this device only).
  const [spots, setSpots] = useState<SavedSpot[]>(() => loadList<SavedSpot>(SPOTS_KEY));
  const updateSpots = (fn: (prev: SavedSpot[]) => SavedSpot[]) => setSpots(prev => { const next = fn(prev); saveList(SPOTS_KEY, next); return next; });
  const allWater = [...nearby, ...streams, ...(picked ? [picked] : [])];
  const selected = allWater.find(w => w.id === selectedId) ?? null;
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const centeredOn = useRef<string>('');
  const userMarker = useRef<any>(null);
  const accCircle = useRef<any>(null);
  const linkLine = useRef<any>(null);
  const livePos = useRef<{ lat: number; lon: number } | null>(null);
  const framedFor = useRef<string>('');
  const hereRef = useRef<{ lat: number; lon: number; acc: number } | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  /** A curated NovaCast water is the same water when its point is inside the outline (or very close, for point-only results). */
  const matchCurated = useCallback((w: OsmWaterBody) =>
    waterBodies.find(c => c.latitude && c.longitude && (
      (w.geometry && pointInGeometry(c.latitude, c.longitude, w.geometry)) ||
      calcDist(w.lat, w.lon, c.latitude, c.longitude) < 0.3
    )) ?? null, [waterBodies]);

  const curatedFor = (w: OsmWaterBody) => (w.curatedKey ? waterBodies.find(c => c.key === w.curatedKey) ?? null : null);

  /** Show results right away with curated names; fill in OpenStreetMap names in the background. */
  const showResults = useCallback(async (results: OsmWaterBody[], lat: number, lon: number) => {
    const withCurated = results.map(w => {
      const c = matchCurated(w);
      return c ? { ...w, name: c.name, isNamed: true, nameSource: 'curated' as const, curatedKey: c.key } : w;
    });
    setNearby(withCurated);
    setSelectedId(null);
    setReconState('map');
    searchCenter.current = { lat, lon };
    // Rivers and creeks load in the background; the lake list doesn't wait for them.
    const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
    streamsFor.current = key;
    setStreams([]);
    fetchStreams(lat, lon).then(list => { if (streamsFor.current === key) setStreams(list); });
    if (withCurated.some(w => w.nameSource === 'none')) {
      try {
        const named = await fetchOsmNamedWater(lat, lon);
        setNearby(prev => applyOsmNames(prev, named));
      } catch { /* names stay as they are; nothing invented */ }
    }
  }, [matchCurated]);

  hereRef.current = here;
  const distOf = (w: OsmWaterBody) => (here ? calcDist(here.lat, here.lon, w.lat, w.lon) : w.distance);

  // Streets around a tapped unnamed pond.
  useEffect(() => {
    if (!selected || selected.nameSource !== 'none' || !selected.geometry || selected.id in shoreStreets) return;
    const id = selected.id;
    setShoreStreets(prev => ({ ...prev, [id]: 'loading' }));
    fetchShoreStreets(id, selected.geometry).then(list => setShoreStreets(prev => ({ ...prev, [id]: list })));
  }, [selected, shoreStreets]);

  // ── Filters (chips over the map) ──────────────────────────────────────
  // Fish are "likely" from the kind and size of the water (general habitat
  // rules, the same ones the Trip Planner uses) or from our curated species
  // list. Never a promise that a fish is there.
  const month = new Date().getMonth();
  const fitsFish = (w: OsmWaterBody, f: FishKey) => {
    const c = w.curatedKey ? waterBodies.find(x => x.key === w.curatedKey) : null;
    const fit = fitFor(f, {
      id: w.id, name: w.name, kind: w.kind, acres: typeof w.areaAcres === 'number' ? w.areaAcres : null,
      distanceMi: 0, lat: w.lat, lon: w.lon, speciesOnFile: c?.species,
    }, month);
    return fit.score >= 2 || (f === 'trout' && fit.score >= 1);
  };
  // Cards say "Likely" only for common fish; trout and smallmouth need cold or rocky
  // water we can't see, so they show only where our lake notes list them.
  const onFile = (w: OsmWaterBody, f: FishKey) => {
    const c = w.curatedKey ? waterBodies.find(x => x.key === w.curatedKey) : null;
    return !!c && fitFor(f, { id: w.id, name: w.name, kind: w.kind, acres: null, distanceMi: 0, lat: w.lat, lon: w.lon, speciesOnFile: c.species }, month).score === 3;
  };
  const likelyFish = (w: OsmWaterBody) => FISH_CHIPS
    .filter(([f]) => (f === 'trout' || f === 'smallmouth') ? onFile(w, f) : fitsFish(w, f))
    .map(([, l]) => l.toLowerCase());
  // The fish you filtered for, on every card, said honestly (on file / likely /
  // worth checking / maybe) with the reason, so a Trout filter never shows
  // cards that only talk about catfish.
  const filterFit = (w: OsmWaterBody) => fishFilter.map(f => {
    const c = w.curatedKey ? waterBodies.find(x => x.key === w.curatedKey) : null;
    const fit = fitFor(f, {
      id: w.id, name: w.name, kind: w.kind, acres: typeof w.areaAcres === 'number' ? w.areaAcres : null,
      distanceMi: 0, lat: w.lat, lon: w.lon, speciesOnFile: c?.species,
    }, month);
    const label = FISH_CHIPS.find(([k]) => k === f)?.[1] ?? f;
    const picky = f === 'trout' || f === 'smallmouth';
    const word = fit.score >= 3 ? 'on file here' : fit.score === 2 ? (picky ? 'worth checking' : 'likely') : fit.score === 1 ? 'maybe' : 'unlikely';
    return { f, text: `${label}: ${word}`, why: fit.why, good: fit.score >= 2 };
  });
  const otherLikely = (w: OsmWaterBody) => likelyFish(w).filter(n => !fishFilter.some(f => f === n || (f === 'bass' && n === 'bass')));
  const isSaved = (w: OsmWaterBody) => spots.some(sp => spotKey(sp.lat, sp.lon) === spotKey(w.lat, w.lon));
  const passes = (w: OsmWaterBody) => {
    if (listFilter === 'streams' && !w.isStream) return false;
    if (listFilter === 'still' && w.isStream) return false;
    if (fishFilter.length && !fishFilter.some(f => fitsFish(w, f))) return false;
    if (publicOnly && accessHint[w.id] !== 'public') return false;
    if (sizeFilter !== 'any') {
      const a = typeof w.areaAcres === 'number' ? w.areaAcres : null;
      if (a === null || w.isStream) return false;
      if (sizeFilter === 'small' && a >= 5) return false;
      if (sizeFilter === 'mid' && (a < 5 || a >= 50)) return false;
      if (sizeFilter === 'big' && a < 50) return false;
    }
    if (maxMi !== null && distOf(w) > maxMi) return false;
    if (savedOnly && !isSaved(w)) return false;
    return true;
  };
  const filtersOn = fishFilter.length + (publicOnly ? 1 : 0) + (sizeFilter !== 'any' ? 1 : 0) + (maxMi !== null ? 1 : 0) + (savedOnly ? 1 : 0) + (listFilter !== 'all' ? 1 : 0);
  const filterKey = [listFilter, fishFilter.join('+'), publicOnly, sizeFilter, maxMi, savedOnly].join('|');
  const clearFilters = () => { setFishFilter([]); setPublicOnly(false); setSizeFilter('any'); setMaxMi(null); setSavedOnly(false); setListFilter('all'); };

  // Nearest waters for the swipe cards (small unnamed ponds left to the list).
  const byNear = (here || userPos) ? [...nearby, ...streams].filter(w => !isSmallPond(w)).sort((x, y) => distOf(x) - distOf(y)) : [];
  const carousel = byNear.filter(passes).slice(0, 10);
  // Public-land check list: the nearest 10, or the nearest 30 when "Public land" is on.
  const toCheck = (publicOnly ? byNear : byNear.filter(passes)).slice(0, publicOnly ? 30 : 10);
  const checkKey = toCheck.map(w => w.id).join(',');
  const accessChecking = toCheck.some(w => !(w.id in accessHint));
  const shownCount = allWater.filter(passes).length;
  // Keep the map filling its box (after the list sheet moves, or the screen turns).
  useEffect(() => {
    const el = mapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => mapInstance.current?.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [reconState]);
  useEffect(() => {
    const t = setTimeout(() => mapInstance.current?.invalidateSize(), 330);
    return () => clearTimeout(t);
  }, [mapTall]);

  // Quick public-land check (USGS PAD-US) for the nearest waters: pin colors + card badges.
  useEffect(() => {
    if (!toCheck.length) return;
    let cancelled = false;
    const todo = toCheck.filter(w => !(w.id in accessHint));
    (async () => {
      for (const w of todo) {
        if (cancelled) return;
        const r = w.isStream ? 60 : Math.min(accessRadius(typeof w.areaAcres === 'number' ? w.areaAcres : null), 150);
        const areas = await fetchPadUs(w.lat, w.lon, r);
        if (cancelled) return;
        const v: 'public' | 'limited' | 'closed' | 'unknown' = !areas || !areas.length ? 'unknown'
          : areas.some(x => !x.isPrivate && !x.restricted) ? 'public'
          : areas.some(x => x.restricted) ? 'limited' : 'closed';
        setAccessHint(prev => ({ ...prev, [w.id]: v }));
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkKey]);

  const displayName = (w: OsmWaterBody) => {
    if (w.nameSource !== 'none') return w.name;
    const where = placeLabel[w.id];
    if (w.picked) return where ? `Water you picked, ${where}` : 'Water you picked';
    return where ? `${w.kind} ${where}` : `${w.kind} (no official name)`;
  };

  /** Map label: the name, or "Pond off Vadera Ct" for unnamed water (kept short). */
  const shortName = (w: OsmWaterBody) => {
    const n = displayName(w)
      .replace(/ \(no official name\)$/, '')
      .replace(/\bCourt\b/, 'Ct').replace(/\bDrive\b/, 'Dr').replace(/\bRoad\b/, 'Rd').replace(/\bStreet\b/, 'St')
      .replace(/\bLane\b/, 'Ln').replace(/\bAvenue\b/, 'Ave').replace(/\bBoulevard\b/, 'Blvd').replace(/\bTerrace\b/, 'Ter')
      .replace(/, [^,]+$/, w.nameSource === 'none' ? '' : '$&');
    return n.length > 28 ? n.slice(0, 27) + '…' : n;
  };

  // Unnamed water: label it by the nearest road/place, working down the list
  // (closest first), one lookup per ~1.1 s to respect OpenStreetMap's limit.
  const labelQueue = nearby.filter(w => w.nameSource === 'none' && (showSmall || !isSmallPond(w))).slice(0, 25);
  const unnamedKey = labelQueue.map(w => w.id).join('|');
  useEffect(() => {
    const queue = labelQueue;
    if (queue.length === 0) return;
    let cancelled = false;
    (async () => {
      for (const w of queue) {
        if (cancelled) return;
        const cached = isCached(w.lat, w.lon);
        const label = await fetchPlaceLabel(w.lat, w.lon);
        if (cancelled) return;
        if (label !== null) setPlaceLabel(prev => (w.id in prev ? prev : { ...prev, [w.id]: label }));
        if (!cached) await new Promise(r => setTimeout(r, 1100));
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unnamedKey]);

  // A tapped pond further down the list gets its label right away.
  useEffect(() => {
    if (!selected || selected.nameSource !== 'none' || selected.id in placeLabel) return;
    let cancelled = false;
    fetchPlaceLabel(selected.lat, selected.lon).then(l => { if (!cancelled && l !== null) setPlaceLabel(prev => ({ ...prev, [selected.id]: l })); });
    return () => { cancelled = true; };
  }, [selected, placeLabel]);

  // Where is it? The road / town at a tapped river, creek or named lake (its
  // closest point for a river), so the angler can tell where the line points.
  const [whereLabel, setWhereLabel] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!selected || selected.nameSource === 'none' || selected.id in whereLabel) return;
    let cancelled = false;
    fetchPlaceLabel(selected.lat, selected.lon).then(l => { if (!cancelled && l) setWhereLabel(prev => ({ ...prev, [selected.id]: l })); });
    return () => { cancelled = true; };
  }, [selected, whereLabel]);

  // Public access for the tapped water (one lookup per water, cached).
  useEffect(() => {
    if (!selected || selected.id in access) return;
    const id = selected.id;
    setAccess(prev => ({ ...prev, [id]: 'loading' }));
    const acres = typeof selected.areaAcres === 'number' ? selected.areaAcres : null;
    const { lat, lon } = selected;
    const osmP = Promise.race([fetchOsmAccess(lat, lon, accessRadius(acres)), new Promise<null>(res => setTimeout(() => res(null), 40000))]);
    fetchPadAccess(lat, lon, acres).then(async pad => {
      if (pad) setAccess(prev => ({ ...prev, [id]: pad }));
      const osm = await osmP;
      setAccess(prev => {
        const cur = prev[id];
        if (cur && cur !== 'loading') return { ...prev, [id]: mergeOsm(cur, osm) };
        return { ...prev, [id]: osm ? mergeOsm({ areas: [], facilities: [], sources: [] }, osm) : null };
      });
    });
  }, [selected, access]);

  const select = (w: OsmWaterBody) => {
    setSelectedId(w.id);
    setTimeout(() => cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
  };
  // Searched for a lake by name: pick it in the results (or as a named spot).
  useEffect(() => {
    const t = searchedWater.current;
    if (!t || nearby.length === 0) return;
    searchedWater.current = null;
    const byName = nearby.find(w => w.name && w.name.toLowerCase() === t.name.toLowerCase());
    const close = [...nearby].sort((a, b) => calcDist(t.lat, t.lon, a.lat, a.lon) - calcDist(t.lat, t.lon, b.lat, b.lon))[0];
    const hit = byName ?? (close && calcDist(t.lat, t.lon, close.lat, close.lon) < 0.4 ? close : null);
    if (hit) {
      const named = hit.nameSource === 'none' ? { ...hit, name: t.name, nameSource: 'osm' as const, isNamed: true } : hit;
      if (named !== hit) setNearby(prev => prev.map(w => (w.id === hit.id ? named : w)));
      select(named);
      return;
    }
    const w: OsmWaterBody = {
      id: `picked-${t.lat.toFixed(5)},${t.lon.toFixed(5)}`, name: t.name, kind: 'Water', nameSource: 'osm',
      lat: t.lat, lon: t.lon, type: 'picked', distance: 0, areaAcres: null, geometry: null, picked: true, isNamed: true,
    };
    setPicked(w);
    select(w);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nearby]);

  // Browse the map without searching first; tap or press-and-hold a lake to pick it.
  const browseMap = () => {
    const last = lastKnownPosition();
    searchId.current++;
    livePos.current = null;
    setUsingDevice(false);
    setHere(null);
    setNearby([]); setStreams([]); setPicked(null); setSelectedId(null);
    setUserPos(last ?? { lat: 39.5, lon: -98.35 });
    setBrowsing(true);
    setError('');
    setReconState('map');
  };
  const findHere = () => {
    const c = mapInstance.current?.getCenter();
    if (!c) return;
    setBrowsing(false);
    setUserPos({ lat: c.lat, lon: c.lng });
    runSearch(++searchId.current, c.lat, c.lng);
  };

  // Tap anywhere on the map that isn't a listed water: a spot of your own.
  onMapTap.current = (lat: number, lon: number) => {
    const from = hereRef.current ?? userPos;
    const w: OsmWaterBody = {
      id: `picked-${lat.toFixed(5)},${lon.toFixed(5)}`, name: '', kind: 'Water', nameSource: 'none',
      lat, lon, type: 'picked', distance: from ? calcDist(from.lat, from.lon, lat, lon) : 0,
      areaAcres: null, geometry: null, picked: true,
    };
    setPicked(w);
    select(w);
  };
  const standHere = (lat: number, lon: number) => {
    manualHere.current = true;
    setHere({ lat, lon, acc: 10 });
    setUserPos({ lat, lon });
  };

  /**
   * Find water around a point. A saved copy from the last 2 weeks is shown as-is
   * (lakes don't move; the angler can tap Refresh). Otherwise search fresh, and
   * fall back to an older saved copy if the services can't be reached.
   */
  const runSearch = useCallback(async (id: number, lat: number, lon: number, force = false) => {
    const saved = readReconCache(lat, lon);
    if (!force && saved && saved.results.length > 0 && Date.now() - saved.at < 14 * 24 * 3600 * 1000) {
      setCachedAt(saved.at);
      await showResults(saved.results, lat, lon);
      return;
    }
    if (typeof navigator.onLine === 'boolean' && !navigator.onLine) {
      if (saved?.results.length) { setCachedAt(saved.at); await showResults(saved.results, lat, lon); return; }
      setError('Your device appears to be offline.'); setReconState('gate'); return;
    }
    setReconState('locating');
    setProgress('Finding lakes and ponds near you…');
    const slow = setTimeout(() => { if (id === searchId.current) setProgress('Still looking. The national map service is slow right now, so this can take up to a minute…'); }, 10000);
    try {
      const results = await discoverNearbyWater(lat, lon);
      if (id !== searchId.current) return;
      if (results.length === 0) { setError('No lakes or ponds were found within about 15 miles.'); setReconState('gate'); return; }
      writeReconCache(lat, lon, results);
      setCachedAt(null);
      await showResults(results, lat, lon);
    } catch (err) {
      if (id !== searchId.current) return;
      if (saved?.results.length) { setCachedAt(saved.at); await showResults(saved.results, lat, lon); return; }
      setError(err instanceof Error && err.message ? err.message : "We couldn't reach the water-data service right now. Try again in a moment.");
      setReconState('gate');
    } finally {
      clearTimeout(slow);
    }
  }, [showResults]);

  const refreshSearch = () => {
    const p = here ?? userPos;
    if (!p) return;
    const id = ++searchId.current;
    runSearch(id, p.lat, p.lon, true);
  };

  const enableLocation = useCallback(() => {
    if (!navigator.geolocation) { setError('This device has no location support. Search manually instead.'); setReconState('manual'); return; }
    setReconState('locating'); setError(''); setProgress('Getting your location…');
    const id = ++searchId.current;
    const onFix = async (pos: GeolocationPosition) => {
      if (id !== searchId.current) return; // the angler backed out or started another search
      const lat = pos.coords.latitude, lon = pos.coords.longitude;
      livePos.current = null;
      setUsingDevice(true);
      setHere({ lat, lon, acc: pos.coords.accuracy });
      setUserPos({ lat, lon });
      await runSearch(id, lat, lon);
    };
    const onDenied = () => {
      if (id !== searchId.current) return;
      setError('Location was denied. You can search a place manually instead.');
      setReconState('manual');
    };
    // Ask for GPS precision. Without it, Android answers with a rough Wi-Fi /
    // cell-tower guess that can be half a mile off. If GPS can't get a fix in
    // time (e.g. indoors), fall back to the rough position rather than failing.
    navigator.geolocation.getCurrentPosition(onFix, (err) => {
      if (err.code === err.PERMISSION_DENIED) { onDenied(); return; }
      navigator.geolocation.getCurrentPosition(onFix, onDenied, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  }, [runSearch]);

  const cancelSearch = () => { searchId.current++; setProgress(''); setReconState('manual'); };

  const searchManual = useCallback(async () => {
    if (!manualQuery.trim()) return;
    setManualLoading(true); setError('');
    if (typeof navigator.onLine === 'boolean' && !navigator.onLine) {
      setError('Your device appears to be offline.');
      setManualLoading(false);
      return;
    }
    try {
      // Place search only resolves text -> coordinates. Waterbody discovery
      // for those coordinates is a separate step below, same as the GPS path.
      const geoRes = await fetchWithTimeout(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(manualQuery)}&limit=1&countrycodes=us`, { headers: { Accept: 'application/json' } }, 15000);
      if (!geoRes.ok) {
        throw new Error(geoRes.status === 429
          ? 'Place search is busy right now. Try again in a moment.'
          : `Place search returned an error (${geoRes.status}). Try again.`);
      }
      const geoData = await geoRes.json();
      if (!geoData.length) { setError("Couldn't find that place. Try a different search."); setManualLoading(false); return; }
      const lat = parseFloat(geoData[0].lat), lon = parseFloat(geoData[0].lon);
      const g = geoData[0];
      const isWater = /^(water|natural|waterway)$/.test(g.class) && /lake|pond|reservoir|water|river|stream|basin/.test(g.type) || /lake|pond|reservoir/.test(g.type);
      searchedWater.current = isWater ? { lat, lon, name: String(g.name || manualQuery).trim() } : null;
      setBrowsing(false);
      livePos.current = null;
      setUsingDevice(false);
      setHere(null);
      setUserPos({ lat, lon });
      setManualLoading(false);
      await runSearch(++searchId.current, lat, lon);
      return;
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "We couldn't reach the water-data service right now. Try again in a moment.");
    }
    setManualLoading(false);
  }, [manualQuery, runSearch]);

  // Init / update Leaflet map whenever we land in 'map' state
  useEffect(() => {
    if (reconState !== 'map' || !userPos || !mapRef.current) return;
    let cancelled = false;

    (async () => {
      await import('leaflet/dist/leaflet.css');
      const L = (await import('leaflet')).default;
      if (cancelled || !mapRef.current) return;

      const here = livePos.current ?? userPos;
      const posKey = `${userPos.lat},${userPos.lon}`;
      if (!mapInstance.current) {
        mapInstance.current = L.map(mapRef.current, { zoomControl: false }).setView([here.lat, here.lon], browsing ? (lastKnownPosition() ? 12 : 4) : driveRef.current ? 13 : 14);
        setTimeout(() => mapInstance.current?.invalidateSize(), 250);
        L.control.zoom({ position: 'bottomright' }).addTo(mapInstance.current);
        mapInstance.current.on('click', (e: any) => onMapTap.current(e.latlng.lat, e.latlng.lng));
        // Press and hold (long press) works too.
        mapInstance.current.on('contextmenu', (e: any) => onMapTap.current(e.latlng.lat, e.latlng.lng));
        const zoomLabels = () => setLabelsOff(mapInstance.current.getZoom() < 12);
        mapInstance.current.on('zoomend', zoomLabels);
        zoomLabels();
        mapInstance.current.on('zoomend moveend', () => declutterLabels(markersRef.current));
      }
      const map = mapInstance.current;
      if (styleShown.current !== mapStyle) {
        removeBaseLayers(baseLayers.current);
        baseLayers.current = addBaseLayers(L, map, mapStyle);
        styleShown.current = mapStyle;
      }
      const wc = waterColors(mapStyle);

      markersRef.current.forEach(m => m.remove());
      markersRef.current = [];

      // "You are here" — one marker, moved as the device moves.
      const userIcon = L.divIcon({
        className: '',
        html: `<div class="recon-me"><div class="recon-me-dot"></div></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      if (userMarker.current) userMarker.current.setLatLng([here.lat, here.lon]);
      else userMarker.current = L.marker([here.lat, here.lon], { icon: userIcon, zIndexOffset: 1000, interactive: false }).addTo(map);
      // Shaded circle = how sure the phone is about your position.
      const acc = hereRef.current?.acc ?? 0;
      if (acc > 30) {
        if (accCircle.current) accCircle.current.setLatLng([here.lat, here.lon]).setRadius(acc);
        else accCircle.current = L.circle([here.lat, here.lon], { radius: acc, color: '#BAE8FF', weight: 1, opacity: 0.5, fillColor: '#BAE8FF', fillOpacity: 0.08, interactive: false }).addTo(map);
      } else if (accCircle.current) { accCircle.current.remove(); accCircle.current = null; }

      // Framing: open close in on you and your nearest water; when a water is
      // tapped, show you and that water together with a line between them.
      if (linkLine.current) { linkLine.current.remove(); linkLine.current = null; }
      const sel = allWater.find(w => w.id === selectedId);
      const frameKey = `${posKey}|${selectedId ?? ''}|${nearby.length}`;
      if (sel) {
        linkLine.current = L.polyline([[here.lat, here.lon], [sel.lat, sel.lon]], { color: '#E6B45A', weight: 2, dashArray: '6 6', opacity: 0.9, interactive: false }).addTo(map);
      }
      if (framedFor.current !== frameKey && !driveRef.current) {
        framedFor.current = frameKey;
        const targets = sel ? [sel] : [...nearby].sort((a, b) => calcDist(here.lat, here.lon, a.lat, a.lon) - calcDist(here.lat, here.lon, b.lat, b.lon)).slice(0, 3);
        if (targets.length) {
          const b = L.latLngBounds([[here.lat, here.lon], ...targets.map(w => [w.lat, w.lon] as [number, number])]);
          map.fitBounds(b, { padding: [36, 36], maxZoom: 16, animate: true });
        } else {
          if (!browsing) map.setView([here.lat, here.lon], 14);
        }
      }

      // Pins for the nearest waters (names on the closest few), on top of the outlines.
      const pinned = [...nearby, ...streams].filter(w => (!isSmallPond(w) && passes(w)) || w.id === selectedId)
        .sort((a, b) => calcDist(here.lat, here.lon, a.lat, a.lon) - calcDist(here.lat, here.lon, b.lat, b.lon)).slice(0, 25);
      if (picked && !pinned.some(w => w.id === picked.id)) pinned.push(picked);
      // A filter changed: frame the matching waters (and you).
      if (filterFramed.current !== filterKey) {
        const first = filterFramed.current === null;
        filterFramed.current = filterKey;
        if (!first && filtersOn > 0 && pinned.length) {
          const pts: [number, number][] = pinned.slice(0, 12).map(w => [w.lat, w.lon]);
          pts.push([here.lat, here.lon]);
          try { map.fitBounds(L.latLngBounds(pts), { padding: [60, 40], maxZoom: 15 }); } catch { /* ignore */ }
        }
      }
      pinned.forEach((w, i) => {
        const isSelected = w.id === selectedId;
        const cls = isSelected ? 'selected' : (accessHint[w.id] && accessHint[w.id] !== 'unknown' ? accessHint[w.id] : '');
        const icon = L.divIcon({
          className: '',
          html: `<div class="wpin ${cls}">${pinSvg(w.kind)}</div>`,
          iconSize: [28, 28], iconAnchor: [14, 14],
        });
        const marker = L.marker([w.lat, w.lon], { icon, zIndexOffset: isSelected ? 900 : 500 - i }).addTo(map);
        // Names only for waters that have one (street labels would crowd the map).
        // Every pinned water gets its name (or "Pond off <street>"); hidden when zoomed far out.
        marker.bindTooltip(shortName(w), { permanent: true, direction: 'top', offset: [0, -14], className: 'wpin-label' });
        marker.on('click', (ev: any) => { L.DomEvent.stopPropagation(ev); select(w); });
        markersRef.current.push(marker);
      });
      declutterLabels(markersRef.current);

      allWater.forEach(w => {
        const isSelected = w.id === selectedId;
        const color = isSelected ? '#E6B45A' : wc.line;

        // 3DHP results carry real polygon geometry — draw the actual waterbody
        // outline, not just a point. OSM fallback results stay point markers.
        if (w.geometry) {
          const layer = L.geoJSON(w.geometry, {
            style: w.isStream
              ? { color: isSelected ? '#E6B45A' : wc.stream, weight: isSelected ? 5 : 3, opacity: 0.85 }
              : {
                color, weight: isSelected ? 3 : 1.5,
                fillColor: isSelected ? color : wc.fill, fillOpacity: isSelected ? 0.5 : wc.fillOpacity,
              },
          }).addTo(mapInstance.current);
          layer.on('click', (ev: any) => { L.DomEvent.stopPropagation(ev); select(w); });
          markersRef.current.push(layer);
          return;
        }

        if (pinned.some(p => p.id === w.id)) return; // already has a pin
        if (filtersOn > 0 && !passes(w)) return;
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:12px;height:12px;border-radius:50%;background:${color};border:2px solid #ffffff;box-shadow:0 0 4px rgba(0,0,0,0.4);"></div>`,
          iconSize: [12, 12],
        });
        const marker = L.marker([w.lat, w.lon], { icon }).addTo(mapInstance.current);
        marker.on('click', (ev: any) => { L.DomEvent.stopPropagation(ev); select(w); });
        markersRef.current.push(marker);
      });
    })();

    return () => { cancelled = true; };
  }, [reconState, userPos, nearby, streams, selectedId, mapStyle, accessHint, picked, filterKey, spots]);

  useEffect(() => {
    return () => {
      if (mapInstance.current) { mapInstance.current.remove(); mapInstance.current = null; }
      userMarker.current = null; linkLine.current = null; accCircle.current = null;
    };
  }, []);

  // Follow the device while the map is open (e.g. driving): the "you" dot and
  // the line to the selected water move with you. The search isn't re-run.
  const [usingDevice, setUsingDevice] = useState(false);

  // ── Drive mode: the map follows you and new water loads as you travel ──
  // (for a passenger, or a phone in a mount). Outside Drive mode the water
  // still refreshes on its own once you're 20+ miles from the last search.
  const [drive, setDrive] = useState(false);
  const driveRef = useRef(false);
  driveRef.current = drive;
  const searchCenter = useRef<{ lat: number; lon: number } | null>(null);
  const refreshing = useRef(false);
  const [driveNote, setDriveNote] = useState('');
  const [wakeOk, setWakeOk] = useState<boolean | null>(null);
  /** Re-renders the Drive list as the car moves. */
  const [, setDriveTick] = useState(0);
  const quietRefresh = async (lat: number, lon: number) => {
    if (refreshing.current) return;
    refreshing.current = true;
    setDriveNote('Loading water for this area…');
    try {
      const saved = readReconCache(lat, lon);
      const results = saved && saved.results.length && Date.now() - saved.at < 14 * 24 * 3600 * 1000
        ? saved.results
        : await discoverNearbyWater(lat, lon);
      if (results.length) {
        if (!saved) writeReconCache(lat, lon, results);
        searchCenter.current = { lat, lon };
        // Names fill in afterwards; the new water shows right away.
        void showResults(results, lat, lon);
        setDriveNote(`Updated: ${results.length} waters around you.`);
      } else setDriveNote('No water found around here yet.');
    } catch { setDriveNote('Couldn\'t load water here. Trying again in a few miles.'); searchCenter.current = { lat, lon }; }
    finally { refreshing.current = false; }
  };
  const quietRefreshRef = useRef(quietRefresh);
  quietRefreshRef.current = quietRefresh;
  // Keep the screen on while driving (where the phone allows it).
  useEffect(() => {
    if (!drive) return;
    let lock: any = null;
    let stopped = false;
    const ask = async () => {
      try {
        const wl = (navigator as any).wakeLock;
        if (!wl) { setWakeOk(false); return; }
        lock = await wl.request('screen');
        if (stopped) { lock.release?.(); return; }
        setWakeOk(true);
      } catch { setWakeOk(false); }
    };
    ask();
    const onVis = () => { if (document.visibilityState === 'visible') ask(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { stopped = true; document.removeEventListener('visibilitychange', onVis); try { lock?.release?.(); } catch { /* ignore */ } };
  }, [drive]);
  // Entering Drive mode: zoom out a little so water ahead shows up.
  useEffect(() => {
    if (!drive || reconState !== 'map' || !mapInstance.current) return;
    const p = livePos.current ?? hereRef.current ?? userPos;
    if (p) mapInstance.current.setView([p.lat, p.lon], 13, { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drive, reconState]);
  const startDrive = () => {
    setDrive(true);
    setSelectedId(null);
    setMapTall(true);
    if (!usingDevice) enableLocation();
  };
  /** Which way the car is heading (degrees), from the phone or from the last two positions. */
  const heading = useRef<number | null>(null);
  const lastFix = useRef<{ lat: number; lon: number } | null>(null);
  // Open straight to the water around you: no extra choice first. If location
  // is refused or fails, the start screen (search a place, etc.) shows instead.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (startInDrive) startDrive(); else enableLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (reconState !== 'map' || !usingDevice || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition((pos) => {
      if (manualHere.current) return; // the angler set their spot by hand
      livePos.current = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      const acc = pos.coords.accuracy;
      userMarker.current?.setLatLng([livePos.current.lat, livePos.current.lon]);
      accCircle.current?.setLatLng([livePos.current.lat, livePos.current.lon]).setRadius(acc);
      // Re-measure distances when the fix gets clearly better or the angler moves.
      setHere(prev => {
        const moved = prev ? calcDist(prev.lat, prev.lon, livePos.current!.lat, livePos.current!.lon) * 1609 : Infinity;
        if (!prev || moved > 75 || acc < prev.acc * 0.7) return { lat: livePos.current!.lat, lon: livePos.current!.lon, acc };
        return prev;
      });
      if (linkLine.current) {
        const pts = linkLine.current.getLatLngs();
        linkLine.current.setLatLngs([[livePos.current.lat, livePos.current.lon], pts[1]]);
      }
      const { lat, lon } = livePos.current;
      const h = pos.coords.heading;
      if (typeof h === 'number' && !Number.isNaN(h) && (pos.coords.speed ?? 0) > 2) heading.current = h;
      else if (lastFix.current && calcDist(lastFix.current.lat, lastFix.current.lon, lat, lon) > 0.03) heading.current = bearingDeg(lastFix.current.lat, lastFix.current.lon, lat, lon);
      if (!lastFix.current || calcDist(lastFix.current.lat, lastFix.current.lon, lat, lon) > 0.03) lastFix.current = { lat, lon };
      if (driveRef.current) { mapInstance.current?.panTo([lat, lon], { animate: true }); setDriveTick(t => t + 1); }
      // New area? Load its water (every ~3 mi in Drive mode, 20+ mi otherwise).
      const c = searchCenter.current;
      if (c && calcDist(c.lat, c.lon, lat, lon) > (driveRef.current ? 3 : 20)) quietRefreshRef.current(lat, lon);
    }, () => { /* keep the last known position */ }, { enableHighAccuracy: true, maximumAge: 5000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [reconState, usingDevice]);

  const recenter = () => {
    if (manualHere.current) {
      // Back to the phone's own location.
      manualHere.current = false;
      if (livePos.current) setHere(prev => ({ lat: livePos.current!.lat, lon: livePos.current!.lon, acc: prev?.acc ?? 50 }));
    }
    const here = livePos.current ?? userPos;
    if (here && mapInstance.current) mapInstance.current.setView([here.lat, here.lon], 15, { animate: true });
  };

  const savedFor = (w: OsmWaterBody) => spots.find(sp => spotKey(sp.lat, sp.lon) === spotKey(w.lat, w.lon));
  const toggleSave = (w: OsmWaterBody) => {
    const existing = savedFor(w);
    if (existing) { updateSpots(prev => prev.filter(sp => sp.id !== existing.id)); return; }
    const streets = shoreStreets[w.id];
    updateSpots(prev => [...prev, {
      id: newId(), savedAt: new Date().toISOString(),
      name: displayName(w), note: '',
      lat: w.lat, lon: w.lon, kind: w.kind,
      areaAcres: typeof w.areaAcres === 'number' ? w.areaAcres : null,
      source: sourceBadge(w, !!curatedFor(w)),
      curatedKey: w.curatedKey ?? null,
      streets: Array.isArray(streets) ? streets : [],
    }]);
  };
  const spotFrom = here ?? userPos;
  const mySpots = (onShow?: (s: SavedSpot) => void) => (
    <MySpots
      spots={spots}
      distanceOf={sp => (spotFrom ? calcDist(spotFrom.lat, spotFrom.lon, sp.lat, sp.lon) : null)}
      directionsHref={sp => directionsUrl(sp.lat, sp.lon, sp.name)}
      onFishHere={sp => onFishHere({ name: sp.name, lat: sp.lat, lon: sp.lon, kind: sp.kind, areaAcres: sp.areaAcres, curatedKey: sp.curatedKey, source: sp.source })}
      onDirections={sp => onGoing?.({ name: sp.name, lat: sp.lat, lon: sp.lon, kind: sp.kind, areaAcres: sp.areaAcres, curatedKey: sp.curatedKey, source: sp.source })}
      onRemove={id => updateSpots(prev => prev.filter(sp => sp.id !== id))}
      onNote={(id, note) => updateSpots(prev => prev.map(sp => (sp.id === id ? { ...sp, note } : sp)))}
      onShow={onShow}
    />
  );

  const backButton = (
    <button onClick={onBack} className="flex items-center gap-1 text-[#4A6878] hover:text-[#7CCBE8] text-xs transition-colors bg-transparent border-none cursor-pointer mb-4">
      <ChevronLeft className="w-3.5 h-3.5" /> Back
    </button>
  );

  if (reconState === 'gate') {
    return (
      <div className="animate-fade-up pt-8 pb-6">
        {backButton}
        <div className="text-center pt-6">
          <MapPin className="w-8 h-8 text-[#7CCBE8] mx-auto mb-4" />
          <div className="font-display text-2xl tracking-wide text-[#BAE8FF] mb-1">Recon</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mb-3">Find &amp; Plan</div>
          <div className="text-sm text-[#A8C8D8] leading-relaxed max-w-[300px] mx-auto mb-6">
            Recon uses your device location to pull real water bodies around you right now — lakes, ponds, and rivers, with distance from where you're standing.
          </div>
          {error && <div className="text-[#FC8181] text-xs mb-4">{error}</div>}
          <button onClick={enableLocation} className="w-full py-4 bg-[rgba(186,232,255,0.06)] border border-[#1A3346] rounded-2xl text-[#BAE8FF] text-sm font-semibold cursor-pointer mb-3 flex items-center justify-center gap-2.5 hover:bg-[rgba(186,232,255,0.1)] hover:border-[rgba(186,232,255,0.3)] transition-all">
            <Navigation className="w-4 h-4" /> Enable Location
          </button>
          <button onClick={() => setReconState('manual')} className="w-full py-3.5 bg-transparent border border-[#1A3346] rounded-2xl text-[#4A6878] text-sm cursor-pointer hover:border-[rgba(186,232,255,0.2)] hover:text-[#A8C8D8] transition-all">
            Search a Place Instead
          </button>
          <button onClick={startDrive} className="w-full py-3.5 bg-transparent border border-[rgba(230,180,90,0.35)] rounded-2xl text-[#E6B45A] text-sm cursor-pointer hover:border-[rgba(230,180,90,0.6)] transition-all flex items-center justify-center gap-2">
            <Car className="w-4 h-4" /> Drive Mode: Spot Water on the Road
          </button>
        </div>
        {(onPlanTrip || onPlanDay) && (
          <div className="mt-8">
            <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2 px-1">Plan ahead</div>
            {onPlanTrip && (
              <button onClick={onPlanTrip} className="w-full text-left bg-[#0c1822] border border-[#1A3346] rounded-2xl px-4 py-3.5 mb-2 cursor-pointer hover:border-[rgba(186,232,255,0.3)]">
                <span className="block text-sm font-semibold text-[#C8E4F0]">Trip Planner</span>
                <span className="block text-xs text-[#4A6878] leading-relaxed">Fishing with others? Everyone picks their fish and reel; we find water that suits you all.</span>
              </button>
            )}
            {onPlanDay && (
              <button onClick={onPlanDay} className="w-full text-left bg-[#0c1822] border border-[#1A3346] rounded-2xl px-4 py-3.5 cursor-pointer hover:border-[rgba(186,232,255,0.3)]">
                <span className="block text-sm font-semibold text-[#C8E4F0]">Plan for a day (Game Plan)</span>
                <span className="block text-xs text-[#4A6878] leading-relaxed">Going later? Pick your fish, time and conditions. Get best times, lures to bring and a shopping list.</span>
              </button>
            )}
          </div>
        )}
        {spots.length > 0 && <div className="mt-8">{mySpots()}</div>}
      </div>
    );
  }

  if (reconState === 'locating') {
    return (
      <div className="animate-fade-up pt-8 pb-6">
        {backButton}
        <div className="text-center pt-14" role="status" aria-live="polite">
          <div className="w-10 h-10 mx-auto mb-5 rounded-full border-2 border-[#1A3346] border-t-[#7CCBE8] animate-spin" />
          <div className="text-sm text-[#C8E4F0] mb-2">{progress || 'Finding water near you…'}</div>
          <div className="text-[11px] text-[#4A6878] max-w-[280px] mx-auto leading-relaxed">Searching USGS map data for lakes and ponds within about 15 miles.</div>
          <button onClick={cancelSearch} className="mt-8 text-xs text-[#4A6878] hover:text-[#7CCBE8] underline underline-offset-2">Cancel and search a place instead</button>
        </div>
      </div>
    );
  }

  if (reconState === 'manual') {
    return (
      <div className="animate-fade-up pt-8 pb-6">
        {backButton}
        <div className="text-[10px] uppercase tracking-[3px] text-[#4A6878] mb-4 font-semibold">Search a City, Address, or Zip</div>
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={manualQuery}
            onChange={e => setManualQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && searchManual()}
            placeholder="e.g. city, address, or zip code"
            className="flex-1 bg-[#0c1822] border border-[#1A3346] rounded-xl text-[#C8E4F0] text-sm px-4 py-3.5 outline-none focus:border-[rgba(186,232,255,0.4)] placeholder-[#4A6878] transition-colors"
          />
          <button onClick={searchManual} disabled={manualLoading} className="px-5 py-3.5 bg-[#0c1822] border border-[#1A3346] rounded-xl text-[#7CCBE8] cursor-pointer hover:bg-[rgba(186,232,255,0.06)] disabled:opacity-40 transition-all">
            <Search className="w-4 h-4" />
          </button>
        </div>
        {error && <div className="text-[#FC8181] text-xs mb-3">{error}</div>}
        <button onClick={enableLocation} className="text-xs text-[#4A6878] hover:text-[#7CCBE8] underline underline-offset-2">
          Try device location instead
        </button>
      </div>
    );
  }

  // reconState === 'map'
  const curatedSelected = selected ? curatedFor(selected) : null;
  const selectedPayload = (): SelectedWater => ({
    name: displayName(selected!),
    lat: selected!.lat,
    lon: selected!.lon,
    kind: selected!.kind,
    areaAcres: typeof selected!.areaAcres === 'number' ? selected!.areaAcres : null,
    curatedKey: selected!.curatedKey ?? null,
    source: sourceBadge(selected!, !!curatedSelected),
    geometry: selected!.geometry ?? null,
    access: accessHint[selected!.id] ?? 'unknown',
  });

  return (
    <div className="animate-fade-up pt-4 pb-6">
      <div className="flex items-center justify-between mb-3">
        {backButton}
        <button onClick={() => setReconState('gate')} className="text-xs text-[#4A6878] hover:text-[#7CCBE8]">Search elsewhere</button>
      </div>

      <div className="relative isolate">
        <div ref={mapRef} className={`recon-map ${mapStyle === 'dark' ? '' : 'light'} ${mapStyle === 'friendly' ? 'street' : ''} ${labelsOff ? 'labels-off' : ''} w-full ${mapTall ? 'h-[62vh]' : 'h-[34vh]'} min-h-[240px] rounded-t-2xl overflow-hidden transition-[height] duration-300`} />
        {/* Filter chips over the map */}
        <div className="recon-chips absolute left-0 right-0 top-2 z-[500] flex gap-2 overflow-x-auto px-2 pb-1" aria-label="Filters">
          <button
            onClick={() => setShowFilters(v => !v)}
            aria-label="More filters"
            aria-expanded={showFilters}
            className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-semibold shadow-md border flex items-center gap-1.5 ${filtersOn ? 'bg-[#1E7FD8] text-white border-[#1E7FD8]' : 'bg-white text-[#10324A] border-white'}`}
          >
            <SlidersHorizontal className="w-4 h-4" />{filtersOn > 0 && <span>{filtersOn}</span>}
          </button>
          <button
            onClick={() => setPublicOnly(v => !v)}
            aria-pressed={publicOnly}
            className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-semibold shadow-md border ${publicOnly ? 'bg-[#22A559] text-white border-[#22A559]' : 'bg-white text-[#10324A] border-white'}`}
          >
            Public land
          </button>
          {FISH_CHIPS.map(([f, label]) => {
            const on = fishFilter.includes(f);
            return (
              <button
                key={f}
                onClick={() => setFishFilter(prev => on ? prev.filter(x => x !== f) : [...prev, f])}
                aria-pressed={on}
                className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-semibold shadow-md border ${on ? 'bg-[#1E7FD8] text-white border-[#1E7FD8]' : 'bg-white text-[#10324A] border-white'}`}
              >
                {label}
              </button>
            );
          })}
          {([['still', 'Lakes & ponds'], ['streams', `Rivers & creeks${streams.length ? ` (${streams.length})` : ''}`]] as const).map(([v, l]) => (
            <button
              key={v}
              onClick={() => setListFilter(listFilter === v ? 'all' : v)}
              aria-pressed={listFilter === v}
              className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-semibold shadow-md border ${listFilter === v ? 'bg-[#1E7FD8] text-white border-[#1E7FD8]' : 'bg-white text-[#10324A] border-white'}`}
            >
              {l}
            </button>
          ))}
        </div>
        {/* Map look */}
        <div className="absolute right-3 top-14 z-[500] flex flex-col items-end gap-2">
          <button
            onClick={() => setShowLayers(v => !v)}
            aria-label="Map look"
            aria-expanded={showLayers}
            className="w-11 h-11 rounded-full bg-white text-[#10324A] shadow-md flex items-center justify-center"
          >
            <Layers className="w-5 h-5" />
          </button>
          {showLayers && (
            <div role="group" aria-label="Map looks" className="rounded-xl overflow-hidden bg-white shadow-lg flex flex-col">
              {(['friendly', 'satellite', 'dark'] as MapStyle[]).map(st => (
                <button
                  key={st}
                  onClick={() => { setMapStyle(st); setShowLayers(false); }}
                  aria-pressed={mapStyle === st}
                  className={`px-4 py-2.5 text-[12px] font-semibold text-left ${mapStyle === st ? 'bg-[#1E7FD8] text-white' : 'text-[#334155]'}`}
                >
                  {MAP_STYLE_LABEL[st]}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="absolute left-3 bottom-8 z-[500] flex items-center gap-2">
          <button
            onClick={recenter}
            aria-label="Center the map on me"
            className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white text-[#10324A] shadow-md text-xs font-semibold"
          >
            <Navigation className="w-3.5 h-3.5" /> {usingDevice ? 'Me' : 'Search point'}
          </button>
          {!browsing && (
            <button
              onClick={() => (drive ? setDrive(false) : startDrive())}
              aria-pressed={drive}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-full shadow-md text-xs font-semibold ${drive ? 'bg-[#E6B45A] text-[#1a1206]' : 'bg-white text-[#10324A]'}`}
            >
              <Car className="w-3.5 h-3.5" /> {drive ? 'Driving' : 'Drive'}
            </button>
          )}
        </div>
      </div>

      {/* The list, in a sheet you pull up over the map */}
      <div className="relative z-10 -mt-5 bg-[#060b10] rounded-t-3xl border-t border-[#1A3346] pt-2 px-1">
        <button
          onClick={() => setMapTall(v => !v)}
          onTouchStart={e => { sheetTouch.current = e.touches[0].clientY; }}
          onTouchEnd={e => {
            const dy = e.changedTouches[0].clientY - (sheetTouch.current ?? e.changedTouches[0].clientY);
            if (dy < -25) setMapTall(false); else if (dy > 25) setMapTall(true);
            sheetTouch.current = null;
          }}
          aria-label={mapTall ? 'Pull up the list' : 'Show more map'}
          className="w-full py-2 flex flex-col items-center gap-1.5"
        >
          <span className="recon-sheet-handle" />
        </button>
        {drive && (() => {
          const me = livePos.current ?? here ?? userPos;
          const dist = (w: OsmWaterBody) => (me ? calcDist(me.lat, me.lon, w.lat, w.lon) : distOf(w));
          const h = heading.current;
          const ahead = (w: OsmWaterBody) => {
            if (h === null || !me) return true;
            const d = Math.abs(((bearingDeg(me.lat, me.lon, w.lat, w.lon) - h) + 540) % 360 - 180);
            return d < 75 || dist(w) < 0.3;
          };
          const all = [...nearby, ...streams].filter(w => !isSmallPond(w)).sort((a, b) => dist(a) - dist(b));
          const list = [...all.filter(ahead), ...all.filter(w => !ahead(w))].slice(0, 4);
          return (
            <div className="mb-3" data-testid="drive-bar">
              <div className="flex items-center justify-between gap-2 px-2 mb-2">
                <div className="text-[11px] uppercase tracking-[2px] text-[#E6B45A] font-semibold flex items-center gap-1.5"><Car className="w-3.5 h-3.5" /> {h !== null ? 'Water ahead and nearby' : 'Water nearby'}</div>
                <button onClick={() => setDrive(false)} className="text-[12px] text-[#A8C8D8] underline underline-offset-2">Exit Drive</button>
              </div>
              {list.length ? list.map(w => (
                <div key={w.id} className="flex items-center gap-2 bg-[#0c1822] border border-[#1A3346] rounded-2xl p-2.5 mb-2" data-testid="drive-row">
                  <button onClick={() => { setDrive(false); select(w); }} className="flex-1 min-w-0 text-left bg-transparent border-none p-0 cursor-pointer">
                    <div className="text-[15px] font-semibold text-[#E8F4FA] leading-snug truncate">{displayName(w)}</div>
                    <div className="text-[12px] text-[#7CCBE8]">{dist(w).toFixed(1)} mi · {w.isStream ? (/river/i.test(w.kind) ? 'river' : 'creek') : sizeWords(typeof w.areaAcres === 'number' ? w.areaAcres : null, w.kind)}</div>
                  </button>
                  <a href={directionsUrl(w.lat, w.lon, displayName(w))} target="_blank" rel="noopener noreferrer"
                    onClick={() => onGoing?.({ name: displayName(w), lat: w.lat, lon: w.lon, kind: w.kind, areaAcres: typeof w.areaAcres === 'number' ? w.areaAcres : null, curatedKey: w.curatedKey ?? null, source: sourceBadge(w, !!curatedFor(w)), geometry: w.geometry ?? null, access: accessHint[w.id] ?? 'unknown' })}
                    className="shrink-0 px-3.5 py-3 rounded-xl bg-[#E6B45A] text-[#1a1206] text-sm font-semibold no-underline" data-testid="drive-go">Go</a>
                  <button onClick={() => toggleSave(w)} aria-label={savedFor(w) ? 'Saved' : 'Save for later'} className={`shrink-0 px-3 py-3 rounded-xl text-sm font-semibold border ${savedFor(w) ? 'bg-[rgba(230,180,90,0.2)] text-[#F5DDA8] border-[#E6B45A]' : 'border-[#1A3346] text-[#BAE8FF]'}`}>
                    <Star className="w-4 h-4" fill={savedFor(w) ? '#E6B45A' : 'none'} />
                  </button>
                </div>
              )) : <div className="text-[12px] text-[#7A98A8] px-2">Looking for water around you…</div>}
              <div className="text-[11px] text-[#7A98A8] px-2 leading-relaxed">Go opens directions for a quick detour. ☆ saves it to My Spots for later. The map follows you and loads new water every few miles. Passengers only: don't tap while driving.</div>
              {driveNote && <div className="text-[11px] text-[#7A98A8] px-2 mt-1">{driveNote}</div>}
              {wakeOk === false && <div className="text-[11px] text-[#7A98A8] px-2 mt-1">This phone can't keep the screen on for the app. Set a longer screen timeout in your phone's settings while driving.</div>}
            </div>
          );
        })()}
        <div className="flex items-baseline justify-between px-2 mb-2">
          <div className="text-base font-semibold text-[#E8F4FA]">{shownCount} {shownCount === 1 ? 'water' : 'waters'}</div>
          {filtersOn > 0 && <button onClick={clearFilters} className="text-xs text-[#7CCBE8] underline underline-offset-2">Clear filters</button>}
        </div>

        {showFilters && (
          <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-3 mb-3">
            <div className="text-[11px] uppercase tracking-wider text-[#7A98A8] mb-1.5">Fish</div>
            <div className="flex flex-wrap gap-1.5 mb-1">
              {FISH_CHIPS.map(([f, label]) => {
                const on = fishFilter.includes(f);
                return <button key={f} onClick={() => setFishFilter(prev => on ? prev.filter(x => x !== f) : [...prev, f])} aria-pressed={on} className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold border ${on ? 'bg-[rgba(30,127,216,0.25)] border-[#1E7FD8] text-[#BAE8FF]' : 'border-[#1A3346] text-[#7A98A8]'}`}>{label}</button>;
              })}
            </div>
            <div className="text-[10px] text-[#4A6878] mb-3 leading-relaxed">"Likely" from the kind and size of the water (or our lake notes where we have them), not a fish count. Check your state's stocking list for trout.</div>
            <div className="text-[11px] uppercase tracking-wider text-[#7A98A8] mb-1.5">Size</div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {([['any', 'Any'], ['small', 'Small pond (under 5 acres)'], ['mid', 'Pond or small lake (5–50)'], ['big', 'Big lake (50+)']] as const).map(([v, l]) => (
                <button key={v} onClick={() => setSizeFilter(v)} aria-pressed={sizeFilter === v} className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold border ${sizeFilter === v ? 'bg-[rgba(30,127,216,0.25)] border-[#1E7FD8] text-[#BAE8FF]' : 'border-[#1A3346] text-[#7A98A8]'}`}>{l}</button>
              ))}
            </div>
            <div className="text-[11px] uppercase tracking-wider text-[#7A98A8] mb-1.5">How far</div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {([[null, 'Any'], [1, 'Within 1 mi'], [5, 'Within 5 mi'], [10, 'Within 10 mi']] as const).map(([v, l]) => (
                <button key={l} onClick={() => setMaxMi(v)} aria-pressed={maxMi === v} className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold border ${maxMi === v ? 'bg-[rgba(30,127,216,0.25)] border-[#1E7FD8] text-[#BAE8FF]' : 'border-[#1A3346] text-[#7A98A8]'}`}>{l}</button>
              ))}
            </div>
            <div className="text-[11px] uppercase tracking-wider text-[#7A98A8] mb-1.5">Show</div>
            <div className="flex flex-wrap gap-1.5">
              {([['all', 'All water'], ['still', 'Lakes & ponds only'], ['streams', 'Rivers & creeks only']] as const).map(([v, l]) => (
                <button key={v} onClick={() => setListFilter(v)} aria-pressed={listFilter === v} className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold border ${listFilter === v ? 'bg-[rgba(30,127,216,0.25)] border-[#1E7FD8] text-[#BAE8FF]' : 'border-[#1A3346] text-[#7A98A8]'}`}>{l}</button>
              ))}
              <button onClick={() => setPublicOnly(v => !v)} aria-pressed={publicOnly} className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold border ${publicOnly ? 'bg-[rgba(34,165,89,0.25)] border-[#22A559] text-[#BFF0D2]' : 'border-[#1A3346] text-[#7A98A8]'}`}>Public land only</button>
              <button onClick={() => setSavedOnly(v => !v)} aria-pressed={savedOnly} className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold border ${savedOnly ? 'bg-[rgba(230,180,90,0.2)] border-[#E6B45A] text-[#F5DDA8]' : 'border-[#1A3346] text-[#7A98A8]'}`}>My saved spots</button>
            </div>
            <button onClick={() => setShowFilters(false)} className="w-full mt-3 py-2.5 rounded-xl bg-[#1E7FD8] text-white text-sm font-semibold">Show {shownCount} {shownCount === 1 ? 'water' : 'waters'}</button>
          </div>
        )}
        {(fishFilter.includes('trout') || fishFilter.includes('smallmouth')) && (
          <div className="text-[11px] text-[#A8C8D8] mb-2 px-2 leading-relaxed">
            {fishFilter.includes('trout') ? 'Trout need cold water: these are the rivers, creeks and bigger lakes worth checking (many lakes are stocked in winter). Your state\'s trout stocking map says for sure.' : 'Smallmouth like rocky rivers and creeks and big, clear lakes: these are worth checking.'}
          </div>
        )}
        {publicOnly && accessChecking && <div className="text-[11px] text-[#7A98A8] mb-2 px-2">Checking the USGS public-lands map for the nearest waters…</div>}

      {browsing ? (
        <div className="bg-[#0c1822] border border-[rgba(186,232,255,0.25)] rounded-xl p-3 mb-3">
          <div className="text-xs text-[#C8E4F0] leading-relaxed mb-2">Move the map to your lake (pinch to zoom), then tap it or press and hold it.</div>
          <button onClick={findHere} className="w-full py-2.5 rounded-xl bg-[rgba(186,232,255,0.1)] border border-[rgba(186,232,255,0.3)] text-[#BAE8FF] text-xs font-semibold cursor-pointer">
            Or list all the water around here
          </button>
        </div>
      ) : (
        <div className="text-[11px] text-[#7CCBE8] mb-2 px-1">Lake not in the list? Tap it on the map.</div>
      )}
      {!browsing && carousel.length > 0 && (
        <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-2 mb-2 -mx-1 px-1" aria-label="Nearest water">
          {carousel.map(w => {
            const a = accessHint[w.id];
            const isSel = w.id === selectedId;
            const fish = likelyFish(w);
            return (
              <button
                key={w.id}
                onClick={() => select(w)}
                className={`snap-start shrink-0 w-[230px] text-left rounded-2xl overflow-hidden border ${isSel ? 'border-[#E6B45A] bg-[rgba(230,180,90,0.1)]' : 'border-[#1A3346] bg-[#0c1822]'}`}
              >
                <div className="relative h-[104px] bg-[#102233]">
                  <img src={satThumb(w.lat, w.lon, w.isStream ? 3 : w.areaAcres)} alt="" loading="lazy" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }} />
                  {a === 'public' && <div className="absolute left-2 top-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#22A559] text-white shadow">Public land ✓</div>}
                  {a === 'limited' && <div className="absolute left-2 top-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E0A21B] text-white shadow">Limited access</div>}
                  {a === 'closed' && <div className="absolute left-2 top-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#D9534F] text-white shadow">Closed / private</div>}
                  {isSaved(w) && <Star className="absolute right-2 top-2 w-4 h-4 text-[#E6B45A] drop-shadow" fill="#E6B45A" aria-label="Saved" />}
                </div>
                <div className="p-3">
                  <div className="text-[14px] font-semibold text-[#E8F4FA] leading-snug line-clamp-2">{displayName(w)}</div>
                  <div className="text-[11px] text-[#7CCBE8] mt-1">{distOf(w).toFixed(1)} mi · {w.isStream ? (/river/i.test(w.kind) ? 'river' : 'creek') : sizeWords(typeof w.areaAcres === 'number' ? w.areaAcres : null, w.kind)}</div>
                  {filterFit(w).map(ff => (
                    <div key={ff.f} data-testid="fish-fit" className={`text-[11px] mt-1 leading-snug ${ff.good ? 'text-[#5BD38C]' : 'text-[#F0C05A]'}`}>🎯 {ff.text}<span className="block text-[10px] text-[#7A98A8]">{ff.why.charAt(0).toUpperCase() + ff.why.slice(1)}</span></div>
                  ))}
                  {(fishFilter.length ? otherLikely(w) : fish).length > 0 && <div className="text-[11px] text-[#A8C8D8] mt-1">{fishFilter.length ? 'Also likely' : 'Likely'}: {(fishFilter.length ? otherLikely(w) : fish).slice(0, 3).join(', ')}</div>}
                </div>
              </button>
            );
          })}
        </div>
      )}
      {cachedAt && (
        <div className="text-[11px] text-[#4A6878] mb-3 px-1">
          Saved from your search on {new Date(cachedAt).toLocaleDateString()}.{' '}
          <button onClick={refreshSearch} className="text-[#7CCBE8] underline underline-offset-2">Refresh</button>
        </div>
      )}
      {usingDevice && here && here.acc > 150 && (
        <div className="text-[11px] text-[#E6B45A] leading-relaxed mb-3 px-1">
          Your phone only knows your location to within about {here.acc >= 300 ? `${(here.acc / 1609).toFixed(1)} mi` : `${Math.round(here.acc * 3.28 / 50) * 50} ft`} (shaded circle). For a sharper fix, turn on Precise location in your phone's location settings, or step outside. Distances update as it improves.
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-[#7A98A8] mb-1 px-1">
        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#22A559]" /> Public land</div>
        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#E0A21B]" /> Limited access</div>
        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#D9534F]" /> Closed</div>
        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#1E9BE8]" /> Not known yet</div>
      </div>
      <div className="text-[10px] text-[#4A6878] mb-4 px-1">Pin colors: USGS public-lands map for the nearest waters. Posted signs always win.</div>

      {selected && (
        <div ref={cardRef} className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4 mb-3">
          <div className="flex items-start justify-between mb-2">
            <div className="font-semibold text-sm text-[#C8E4F0]">{displayName(selected)}</div>
            <div className="flex items-center gap-3 shrink-0 ml-2">
              <button
                onClick={() => toggleSave(selected)}
                aria-label={savedFor(selected) ? 'Remove from My Spots' : 'Save to My Spots'}
                className={`flex items-center gap-1 text-xs font-semibold ${savedFor(selected) ? 'text-[#E6B45A]' : 'text-[#7CCBE8] hover:text-[#BAE8FF]'}`}
              >
                <Star className="w-4 h-4" fill={savedFor(selected) ? '#E6B45A' : 'none'} /> {savedFor(selected) ? 'Saved' : 'Save'}
              </button>
              <button onClick={() => setSelectedId(null)} aria-label="Close" className="text-[#4A6878] hover:text-[#BAE8FF]"><X className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-[rgba(186,232,255,0.07)] border border-[#1A3346] text-[#A8C8D8] font-semibold uppercase tracking-wide">Source: {sourceBadge(selected, !!curatedSelected)}</span>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-[rgba(230,180,90,0.08)] border border-[rgba(230,180,90,0.25)] text-[#E6B45A] font-semibold uppercase tracking-wide">{ACCESS_WORDS[accessHint[selected.id] ?? 'unknown']}</span>
          </div>
          {selected.nameSource === 'none' && shoreStreets[selected.id] && (
            <div className="text-[11px] text-[#A8C8D8] mb-2">
              {shoreStreets[selected.id] === 'loading'
                ? 'Looking up the streets around it…'
                : (shoreStreets[selected.id] as string[]).length > 0
                  ? <>Streets around it: <span className="text-[#C8E4F0]">{(shoreStreets[selected.id] as string[]).join(', ')}</span></>
                  : null}
            </div>
          )}
          <div className="text-xs text-[#7CCBE8] mb-3">
            {distOf(selected).toFixed(1)} mi {selected.isStream ? 'to the closest point' : 'away'} · {selected.kind}
            {selected.isStream && typeof selected.lengthMi === 'number' && <> · about {selected.lengthMi} mi of it within 15 miles</>}
            {typeof selected.areaAcres === 'number' && selected.areaAcres > 0 && <> · approx. {selected.areaAcres < 10 ? selected.areaAcres.toFixed(1) : Math.round(selected.areaAcres)} acres</>}
          </div>
          {whereLabel[selected.id] && (
            <div className="text-[13px] text-[#C8E4F0] mb-3 flex items-start gap-1.5" data-testid="where-label">
              <MapPin className="w-4 h-4 text-[#E6B45A] shrink-0 mt-0.5" />
              <span>{selected.isStream ? 'Closest point: ' : 'Where: '}{whereLabel[selected.id].replace(/^off /, 'off ')}</span>
            </div>
          )}
          {selected.picked && (
            <div className="bg-[#060b10] border border-[#1A3346] rounded-xl px-3 py-2.5 mb-3 text-xs text-[#A8C8D8] leading-relaxed">
              A spot you picked on the map. It isn't in the government water data, so we don't know its size or name, but Directions, Fish Here and Save all work.
              <button onClick={() => standHere(selected.lat, selected.lon)} className="mt-2 w-full py-2 rounded-lg border border-[rgba(186,232,255,0.3)] text-[#BAE8FF] text-xs font-semibold bg-transparent cursor-pointer">
                I'm standing here (fix my dot)
              </button>
            </div>
          )}

          {curatedSelected ? (
            <>
              {curatedSelected.species.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {curatedSelected.species.map((sp, i) => (
                    <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-[rgba(186,232,255,0.07)] border border-[#1A3346] text-[#7CCBE8]">{sp}</span>
                  ))}
                </div>
              )}
              {curatedSelected.special_regs ? (
                <div className="text-xs text-[#FC8181] bg-[rgba(252,129,129,0.06)] border border-[rgba(252,129,129,0.2)] rounded-xl px-3 py-2">{curatedSelected.special_regs}</div>
              ) : (
                <div className="text-xs text-[#4A6878]">No special regulations on file for this spot.</div>
              )}
            </>
          ) : (
            <div className="text-xs text-[#4A6878] leading-relaxed flex gap-2">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>Not in our verified database yet. Public map data only gives us the outline — not depth, species, or regulations. That data comes from anglers curating it directly.</span>
            </div>
          )}
          {(() => {
            const a = access[selected.id];
            const publicArea = a && a !== 'loading' ? a.areas.find(x => !x.isPrivate && !x.restricted) : undefined;
            const restrictedArea = a && a !== 'loading' ? a.areas.find(x => x.restricted) : undefined;
            const privateArea = a && a !== 'loading' ? a.areas.find(x => x.isPrivate) : undefined;
            return (
              <div className="mt-3 bg-[#060b10] border border-[#1A3346] rounded-xl px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-1">Can I fish here?</div>
                {a === 'loading' && <div className="text-xs text-[#4A6878]">Checking public parks and conservation areas…</div>}
                {a === undefined && <div className="text-xs text-[#4A6878]">…</div>}
                {a === null && (
                  <div className="text-xs text-[#4A6878]">
                    Couldn't reach the public-land data right now.{' '}
                    <button
                      onClick={() => setAccess(prev => { const next = { ...prev }; delete next[selected.id]; return next; })}
                      className="text-[#7CCBE8] underline underline-offset-2"
                    >
                      Try again
                    </button>
                  </div>
                )}
                {a && a !== 'loading' && (
                  <>
                    {publicArea ? (
                      <div className="text-xs text-[#4ADE80] leading-relaxed">
                        Inside or next to <span className="font-semibold">{publicArea.name}</span> ({publicArea.kind.toLowerCase()}{publicArea.operator ? `, ${publicArea.operator}` : ''}). Likely public. Check posted rules and hours.
                      </div>
                    ) : restrictedArea ? (
                      <div className="text-xs text-[#E6B45A] leading-relaxed">Inside or next to <span className="font-semibold">{restrictedArea.name}</span> ({restrictedArea.kind.toLowerCase()}). Public land with limits: it may need a permit or be open only some seasons or hours. Check the rules before you go.</div>
                    ) : privateArea ? (
                      <div className="text-xs text-[#FC8181] leading-relaxed">Inside <span className="font-semibold">{privateArea.name}</span>, which is mapped as private or members only.</div>
                    ) : (
                      <div className="text-xs text-[#E6B45A] leading-relaxed">Not inside any mapped public park or conservation area. Could be private. Check signs before fishing.</div>
                    )}
                    {a.nearbyLand && a.nearbyLand.length > 0 && (
                      <div className="text-[11px] text-[#7CCBE8] leading-relaxed mt-1.5">Public land within about half a mile (not necessarily this water): {a.nearbyLand.join(', ')}.</div>
                    )}
                    {a.osmPending && <div className="text-[10px] text-[#4A6878] mt-1">Still checking for piers and boat ramps…</div>}
                    {a.facilities.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {a.facilities.map(f => <span key={f} className="text-[10px] px-2 py-0.5 rounded-full bg-[rgba(186,232,255,0.07)] border border-[#1A3346] text-[#7CCBE8]">{f}</span>)}
                      </div>
                    )}
                    <div className="text-[10px] text-[#4A6878] mt-1.5">From {a.sources.join(' and ') || 'public map data'}. Posted signs always win.</div>
                  </>
                )}
              </div>
            );
          })()}
          <div className="text-[11px] text-[#4A6878] leading-relaxed mt-2">{ACCESS_NOTE}</div>

          <div className="grid grid-cols-2 gap-2 mt-3">
            <a
              href={directionsUrl(selected.lat, selected.lon, displayName(selected))}
              target="_blank"
              rel="noreferrer"
              onClick={() => onGoing?.(selectedPayload())}
              className="flex items-center justify-center gap-1.5 py-3 rounded-xl border border-[#1A3346] text-[#7CCBE8] text-sm font-semibold no-underline hover:border-[rgba(186,232,255,0.3)]"
            >
              <Navigation className="w-4 h-4" /> Directions
            </a>
            <button
              onClick={() => onFishHere(selectedPayload())}
              className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[rgba(186,232,255,0.12)] border border-[rgba(186,232,255,0.35)] text-[#BAE8FF] text-sm font-semibold cursor-pointer"
            >
              <Fish className="w-4 h-4" /> Fish Here
            </button>
          </div>
          <a
            href={googlePlaceUrl(selected.nameSource === 'none' ? null : displayName(selected), selected.lat, selected.lon)}
            target="_blank"
            rel="noreferrer"
            className="block text-center text-xs text-[#4A6878] hover:text-[#7CCBE8] mt-2.5 underline underline-offset-2"
          >
            See photos &amp; reviews on Google Maps
          </a>
        </div>
      )}

      {!(browsing && nearby.length === 0) && (() => {
        const pool = allWater.filter(passes);
        const byDist = [...pool].sort((a, b) => distOf(a) - distOf(b));
        const main = byDist.filter(w => !isSmallPond(w));
        const small = byDist.filter(w => isSmallPond(w));
        const row = (w: OsmWaterBody) => {
          const curated = curatedFor(w);
          return (
            <button key={w.id} onClick={() => select(w)} className="w-full text-left bg-[#0c1822] border border-[#1A3346] rounded-xl p-2.5 mb-2 flex items-center justify-between gap-3 hover:border-[rgba(186,232,255,0.25)] transition-all">
              <img src={satThumb(w.lat, w.lon, w.isStream ? 3 : w.areaAcres, 160, 160)} alt="" loading="lazy" className="w-14 h-14 rounded-lg object-cover bg-[#102233] shrink-0" onError={e => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }} />
              <div className="flex-1 min-w-0">
                <div className="text-sm text-[#C8E4F0] font-medium flex items-center gap-1.5">
                  {displayName(w)}
                  {curated && <span className="w-1.5 h-1.5 rounded-full bg-[#7CCBE8]" />}
                  {savedFor(w) && <Star className="w-3 h-3 text-[#E6B45A]" fill="#E6B45A" aria-label="Saved" />}
                </div>
                <div className="text-[11px] text-[#4A6878]">
                  {w.kind} · {sourceBadge(w, !!curated)}
                  {typeof w.areaAcres === 'number' && w.areaAcres > 0 && <> · approx. {w.areaAcres < 10 ? w.areaAcres.toFixed(1) : Math.round(w.areaAcres)} acres</>}
                  {w.isStream && typeof w.lengthMi === 'number' && <> · {w.lengthMi} mi nearby</>}
                </div>
                {filterFit(w).map(ff => (
                  <div key={ff.f} className={`text-[11px] mt-0.5 ${ff.good ? 'text-[#5BD38C]' : 'text-[#F0C05A]'}`}>🎯 {ff.text}</div>
                ))}
                {(() => { const f = fishFilter.length ? otherLikely(w) : likelyFish(w); const a = accessHint[w.id]; return (f.length > 0 || a === 'public') && (
                  <div className="text-[11px] text-[#A8C8D8] mt-0.5">{a === 'public' && <span className="text-[#5BD38C] font-semibold">Public land ✓ </span>}{f.length > 0 && <>{fishFilter.length ? 'Also likely' : 'Likely'}: {f.slice(0, 3).join(', ')}</>}</div>
                ); })()}
              </div>
              <div className="text-xs text-[#7CCBE8] shrink-0 ml-2">{distOf(w).toFixed(1)} mi</div>
            </button>
          );
        };
        return (
          <>
            {mySpots(sp => { const hit = nearby.find(w => spotKey(w.lat, w.lon) === spotKey(sp.lat, sp.lon)); if (hit) select(hit); })}
            {listFilter === 'streams' && streams.length === 0 && (
              <div className="text-xs text-[#4A6878] mb-2 px-1">Looking for rivers and creeks… (named ones only, from the USGS map)</div>
            )}
            {listFilter === 'streams' && streams.length > 0 && (
              <div className="text-[11px] text-[#4A6878] mb-2 px-1 leading-relaxed">Trout, smallmouth and many sunfish live in moving water. Distance is to the closest point of each one; Directions go there. Check that the bank is public before you fish.</div>
            )}
            <div className="text-[10px] text-[#4A6878] mb-2 uppercase tracking-wider px-1">{main.length} {listFilter === 'streams' ? 'rivers & creeks' : listFilter === 'still' ? 'lakes & ponds' : 'lakes, ponds, rivers & creeks'} within ~15 miles · tap one for directions or to fish it</div>
            {main.length === 0 && filtersOn > 0 && (
              <div className="text-xs text-[#7A98A8] px-2 py-4 text-center">No water matches these filters{publicOnly && accessChecking ? ' yet (still checking public land)' : ''}. <button onClick={clearFilters} className="text-[#7CCBE8] underline underline-offset-2">Clear filters</button></div>
            )}
            {main.map(row)}
            {small.length > 0 && (
              <button onClick={() => setShowSmall(v => !v)} className="w-full py-3 mb-2 rounded-xl border border-dashed border-[#1A3346] text-xs text-[#4A6878] hover:text-[#7CCBE8]">
                {showSmall ? 'Hide' : 'Show'} {small.length} small ponds (under 1 acre)
              </button>
            )}
            {showSmall && small.map(row)}
          </>
        );
      })()}
      </div>
    </div>
  );
}
