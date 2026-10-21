import * as functions from 'firebase-functions/v1';
import { defineSecret } from 'firebase-functions/params';
import { queryNearbyWater } from './discovery';
import { CACHE_SECONDS, fetchOpenWeather, parseKind } from './weather';

// Set with: firebase functions:secrets:set OPENWEATHER_API_KEY (never in code/env files).
const OPENWEATHER_API_KEY = defineSecret('OPENWEATHER_API_KEY');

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
export const nearbyWater = functions
  .region('us-central1')
  .https.onRequest(async (req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }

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

    try {
      const { features, layerId } = await queryNearbyWater(lat, lon, radiusMeters);
      res.status(200).json({ features, layerId });
    } catch (err) {
      functions.logger.error('nearbyWater failed', { message: err instanceof Error ? err.message : String(err) });
      res.status(502).json({ error: 'service_unreachable' });
    }
  });

// GET /weather?kind=current|forecast&lat=..&lon=..
// OpenWeather proxy — the key stays server-side. Body is OpenWeather's own
// JSON (cod/message included) so the client parses it exactly as before.
export const weather = functions
  .runWith({ secrets: [OPENWEATHER_API_KEY], timeoutSeconds: 20, memory: '128MB', maxInstances: 10 })
  .region('us-central1')
  .https.onRequest(async (req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }
    if (req.method !== 'GET') {
      res.status(405).json({ cod: '405', message: 'method_not_allowed' });
      return;
    }

    const kind = parseKind(req.query.kind);
    const lat = parseFloat(String(req.query.lat ?? ''));
    const lon = parseFloat(String(req.query.lon ?? ''));
    if (!kind) {
      res.status(400).json({ cod: '400', message: 'invalid_kind' });
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      res.status(400).json({ cod: '400', message: 'invalid_coordinates' });
      return;
    }

    const key = OPENWEATHER_API_KEY.value();
    if (!key) {
      functions.logger.error('weather: OPENWEATHER_API_KEY secret is empty');
      res.status(503).json({ cod: '503', message: 'weather_not_configured' });
      return;
    }

    try {
      const { status, body } = await fetchOpenWeather(kind, lat, lon, key);
      if (status === 200) res.set('Cache-Control', `public, max-age=${CACHE_SECONDS[kind]}`);
      // Never forward upstream auth errors verbatim — they'd hint at key state.
      if (status === 401) {
        functions.logger.error('weather: OpenWeather rejected the key (401)');
        res.status(502).json({ cod: '502', message: 'weather_unavailable' });
        return;
      }
      res.status(status).json(body);
    } catch (err) {
      functions.logger.error('weather failed', { message: err instanceof Error ? err.message : String(err) });
      res.status(502).json({ cod: '502', message: 'weather_unreachable' });
    }
  });
