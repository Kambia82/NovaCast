import * as functions from 'firebase-functions/v1';
import { queryNearbyWater, distanceMiles, type NearbyWaterFeature, type WaterSource } from './discovery';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

initializeApp();
import Anthropic from '@anthropic-ai/sdk';
import { askCoach } from './coach';
import { buildQuery, runOverpass, type OsmKind } from './osm';
import { queryNearbyStreams, type NearbyStream } from './streams';

const DEFAULT_RADIUS_METERS = 24140; // ~15 miles, matches the existing Overpass radius
const MAX_RADIUS_METERS = 40000; // hard cap so a bad/abusive request can't force a huge query

function setCors(res: functions.Response): void {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
}

// Server-side proxy: the NovaCast client only ever calls this function. It
// never talks to USGS 3DHP directly, so the browser's CORS/reachability
// characteristics against nationalmap.gov are irrelevant to the app working.
// ── NEARBY WATER CACHE ────────────────────────────────────────────────────
// Water doesn't move, and USGS is sometimes very slow. Results are kept per
// ~1 km grid square: in memory for this instance, and in Firestore
// (`nearbyWaterCache`, server-only: client rules deny it) so every instance
// and every later visit can answer at once. Fresh for 30 days; an older copy
// is still served if USGS can't be reached at all.
const CACHE_FRESH_MS = 30 * 24 * 60 * 60 * 1000;
const memCache = new Map<string, { at: number; features: NearbyWaterFeature[]; layerId: number; source?: WaterSource }>();
// v2: results now include city-park lakes from NHD's medium-resolution layer.
const cacheKey = (lat: number, lon: number, r: number) => `v2_${lat.toFixed(2)}_${lon.toFixed(2)}_${Math.round(r)}`;

async function readCache(key: string) {
  const mem = memCache.get(key);
  if (mem) return mem;
  try {
    const doc = await getFirestore().collection('nearbyWaterCache').doc(key).get();
    if (!doc.exists) return null;
    const d = doc.data() as { at: number; layerId: number; json: string; source?: WaterSource };
    const entry = { at: d.at, layerId: d.layerId, source: d.source, features: JSON.parse(d.json) as NearbyWaterFeature[] };
    memCache.set(key, entry);
    return entry;
  } catch (err) {
    functions.logger.warn('nearbyWater cache read failed', { message: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

async function writeCache(key: string, features: NearbyWaterFeature[], layerId: number, source: WaterSource) {
  const entry = { at: Date.now(), features, layerId, source };
  memCache.set(key, entry);
  if (memCache.size > 300) memCache.delete(memCache.keys().next().value as string);
  try {
    // GeoJSON has nested arrays, which Firestore can't store directly: keep it as a JSON string.
    await getFirestore().collection('nearbyWaterCache').doc(key).set({ at: entry.at, layerId, source, json: JSON.stringify(features) });
  } catch (err) {
    functions.logger.warn('nearbyWater cache write failed', { message: err instanceof Error ? err.message : String(err) });
  }
}

/** Cached results were measured from the grid square, not this exact spot: re-measure and re-sort. */
/** 3DHP first; if it hasn't answered in 12 s (or fails / finds nothing), the USGS NHD backup. */
async function findWater(lat: number, lon: number, radiusMeters: number) {
  const primaryP = queryNearbyWater(lat, lon, radiusMeters, '3dhp');
  primaryP.catch(() => undefined); // handled below
  try {
    const primary = await Promise.race([
      primaryP,
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('3dhp_slow')), 12000)),
    ]);
    if (primary.features.length > 0) return primary;
  } catch (err) {
    functions.logger.warn('nearbyWater: 3DHP slow or failed, trying NHD', { message: err instanceof Error ? err.message : String(err) });
  }
  try {
    const backup = await queryNearbyWater(lat, lon, radiusMeters, 'nhd');
    if (backup.features.length > 0) return backup;
  } catch (err) {
    functions.logger.warn('nearbyWater: NHD failed too, waiting on 3DHP', { message: err instanceof Error ? err.message : String(err) });
  }
  // Both had trouble: the 3DHP search may still finish (it's often just slow).
  return Promise.race([
    primaryP,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('usgs_unreachable')), 60000)),
  ]);
}

const fromHere = (features: NearbyWaterFeature[], lat: number, lon: number) => features
  .map(f => ({ ...f, distanceMi: f.lat !== null && f.lon !== null ? distanceMiles(lat, lon, f.lat, f.lon) : f.distanceMi }))
  .sort((a, b) => (a.distanceMi ?? Infinity) - (b.distanceMi ?? Infinity));

export const nearbyWater = functions
  .region('us-central1')
  .runWith({ timeoutSeconds: 120, memory: '256MB' })
  .https.onRequest(async (req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }
    if (req.query.op === 'osm') { await handleOsm(req, res); return; }
    if (req.query.op === 'streams') { await handleStreams(req, res); return; }

    const lat = parseFloat(String(req.query.lat ?? ''));
    const lon = parseFloat(String(req.query.lon ?? ''));
    const radiusParam = parseFloat(String(req.query.radius ?? ''));
    const radiusMeters = Number.isFinite(radiusParam) && radiusParam > 0
      ? Math.min(radiusParam, MAX_RADIUS_METERS)
      : DEFAULT_RADIUS_METERS;

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      res.status(400).json({ error: 'invalid_coordinates' });
      return;
    }

    const key = cacheKey(lat, lon, radiusMeters);
    const cached = await readCache(key);
    // Copy saved before the v2 cache keys: used only if USGS can't be reached now.
    const legacy = cached ? null : await readCache(key.replace(/^v2_/, ''));
    if (cached && Date.now() - cached.at < CACHE_FRESH_MS) {
      res.status(200).json({ features: fromHere(cached.features, lat, lon), layerId: cached.layerId, source: cached.source ?? '3dhp', cached: true });
      return;
    }

    try {
      const { features, layerId, source } = await findWater(lat, lon, radiusMeters);
      if (features.length > 0) await writeCache(key, features, layerId, source);
      res.status(200).json({ features, layerId, source });
    } catch (err) {
      const older = cached ?? legacy;
      if (older) {
        // USGS unreachable, but we have an older copy: water rarely changes.
        res.status(200).json({ features: fromHere(older.features, lat, lon), layerId: older.layerId, source: older.source ?? '3dhp', cached: true, stale: true });
        return;
      }
      functions.logger.error('nearbyWater failed', { message: err instanceof Error ? err.message : String(err) });
      res.status(502).json({ error: 'service_unreachable' });
    }
  });

// ── NEARBY RIVERS & CREEKS ────────────────────────────────────────────────
// Named streams from USGS NHD (functions/src/streams.ts). Cached like the
// water search: memory + Firestore `nearbyStreamsCache`, fresh 30 days, an
// older copy served if USGS can't be reached.
const streamMem = new Map<string, { at: number; streams: NearbyStream[] }>();
const streamsFromHere = (streams: NearbyStream[], lat: number, lon: number) => streams
  .map(s => ({ ...s, distanceMi: distanceMiles(lat, lon, s.lat, s.lon) }))
  .sort((a, b) => a.distanceMi - b.distanceMi);

// Served through the existing nearbyWater function (?op=streams): creating a
// new public HTTPS function needs an IAM permission the CI account doesn't have.
async function handleStreams(req: functions.https.Request, res: functions.Response): Promise<void> {
    const lat = parseFloat(String(req.query.lat ?? ''));
    const lon = parseFloat(String(req.query.lon ?? ''));
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      res.status(400).json({ error: 'invalid_coordinates' });
      return;
    }
    const key = cacheKey(lat, lon, DEFAULT_RADIUS_METERS);
    let cached = streamMem.get(key) ?? null;
    if (!cached) {
      try {
        const doc = await getFirestore().collection('nearbyStreamsCache').doc(key).get();
        if (doc.exists) {
          const d = doc.data() as { at: number; json: string };
          cached = { at: d.at, streams: JSON.parse(d.json) };
          streamMem.set(key, cached);
        }
      } catch (err) {
        functions.logger.warn('nearbyStreams cache read failed', { message: err instanceof Error ? err.message : String(err) });
      }
    }
    if (cached && Date.now() - cached.at < CACHE_FRESH_MS) {
      res.status(200).json({ streams: streamsFromHere(cached.streams, lat, lon), cached: true });
      return;
    }
    try {
      const streams = await queryNearbyStreams(lat, lon, DEFAULT_RADIUS_METERS);
      const entry = { at: Date.now(), streams };
      streamMem.set(key, entry);
      if (streamMem.size > 300) streamMem.delete(streamMem.keys().next().value as string);
      try {
        await getFirestore().collection('nearbyStreamsCache').doc(key).set({ at: entry.at, json: JSON.stringify(streams) });
      } catch (err) {
        functions.logger.warn('nearbyStreams cache write failed', { message: err instanceof Error ? err.message : String(err) });
      }
      res.status(200).json({ streams });
    } catch (err) {
      if (cached) { res.status(200).json({ streams: streamsFromHere(cached.streams, lat, lon), cached: true, stale: true }); return; }
      functions.logger.error('nearbyStreams failed', { message: err instanceof Error ? err.message : String(err) });
      res.status(502).json({ error: 'service_unreachable' });
    }
}

// ── OPENSTREETMAP LOOKUPS ─────────────────────────────────────────────────
// "Can I fish here?" (parks / conservation areas around a water, piers, ramps)
// and OpenStreetMap names for USGS water. Fixed query shapes only. Cached in
// memory per ~100 m spot for 7 days.
const osmCache = new Map<string, { at: number; elements: unknown[] }>();
const OSM_FRESH_MS = 7 * 24 * 60 * 60 * 1000;

// Served through nearbyWater (?op=osm&kind=access|names), same reason as streams.
async function handleOsm(req: functions.https.Request, res: functions.Response): Promise<void> {
    const kind = String(req.query.kind ?? '') as OsmKind;
    const lat = parseFloat(String(req.query.lat ?? ''));
    const lon = parseFloat(String(req.query.lon ?? ''));
    const r = Math.min(2500, Math.max(100, parseFloat(String(req.query.r ?? '500')) || 500));
    if ((kind !== 'access' && kind !== 'names') || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      res.status(400).json({ error: 'invalid_request' });
      return;
    }
    const key = kind === 'access' ? `a_${lat.toFixed(3)}_${lon.toFixed(3)}_${Math.round(r / 100)}` : `n_${lat.toFixed(2)}_${lon.toFixed(2)}`;
    const hit = osmCache.get(key);
    if (hit && Date.now() - hit.at < OSM_FRESH_MS) { res.status(200).json({ elements: hit.elements, cached: true }); return; }
    try {
      const { elements } = await runOverpass(buildQuery(kind, lat, lon, r));
      if (osmCache.size > 2000) osmCache.clear();
      osmCache.set(key, { at: Date.now(), elements });
      res.status(200).json({ elements });
    } catch (err) {
      functions.logger.warn('osmLookup failed', { kind, message: err instanceof Error ? err.message : String(err) });
      res.status(502).json({ error: 'service_unreachable' });
    }
}

// ── AI COACH ──────────────────────────────────────────────────────────────
// Free-form on-the-bank questions → Claude. The API key is a Firebase secret
// (set with: firebase functions:secrets:set ANTHROPIC_API_KEY) and never
// reaches the browser. Every call costs money, so the endpoint is limited to
// NovaCast's own origins, capped in size, and rate-limited per IP.


const COACH_ALLOWED_ORIGINS = new Set([
  'https://novacast-26e4c.web.app',
  'https://novacast-26e4c.firebaseapp.com',
  'https://fishintuition.web.app',
  'https://fishintuition.firebaseapp.com',
]);
const isAllowedOrigin = (origin: string) =>
  COACH_ALLOWED_ORIGINS.has(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

const COACH_MAX_BODY_BYTES = 32_000;
const COACH_RATE_WINDOW_MS = 10 * 60 * 1000;
const COACH_RATE_MAX = 30; // requests per IP per window, per function instance
const coachHits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (coachHits.get(ip) ?? []).filter(t => now - t < COACH_RATE_WINDOW_MS);
  recent.push(now);
  coachHits.set(ip, recent);
  if (coachHits.size > 5000) coachHits.clear(); // keep memory bounded
  return recent.length > COACH_RATE_MAX;
}

let anthropicClient: Anthropic | null = null;

export const coach = functions
  .runWith({ secrets: ['ANTHROPIC_API_KEY'], timeoutSeconds: 60, memory: '256MB' })
  .region('us-central1')
  .https.onRequest(async (req, res) => {
    const origin = String(req.headers.origin ?? '');
    if (isAllowedOrigin(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
    }
    res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.status(204).send(''); return; }
    if (req.method !== 'POST') { res.status(405).json({ error: 'method_not_allowed' }); return; }
    if (!isAllowedOrigin(origin)) { res.status(403).json({ error: 'origin_not_allowed' }); return; }
    if (Number(req.headers['content-length'] ?? 0) > COACH_MAX_BODY_BYTES) { res.status(413).json({ error: 'too_large' }); return; }
    if (rateLimited(req.ip ?? 'unknown')) { res.status(429).json({ error: 'rate_limited' }); return; }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) { res.status(503).json({ error: 'not_configured' }); return; }
    anthropicClient ??= new Anthropic({ apiKey, timeout: 45_000, maxRetries: 1 });

    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    try {
      const result = await askCoach(anthropicClient, body.messages, body.context);
      if (result.ok) res.status(200).json({ reply: result.reply });
      else res.status(result.status).json({ error: result.error });
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) {
        res.status(429).json({ error: 'busy' });
      } else if (err instanceof Anthropic.APIError) {
        functions.logger.error('coach: Anthropic API error', { status: err.status, message: err.message });
        res.status(502).json({ error: 'ai_unavailable' });
      } else {
        functions.logger.error('coach failed', { message: err instanceof Error ? err.message : String(err) });
        res.status(500).json({ error: 'internal' });
      }
    }
  });
