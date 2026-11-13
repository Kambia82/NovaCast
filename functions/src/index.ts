import * as functions from 'firebase-functions/v1';
import { queryNearbyWater } from './discovery';
import Anthropic from '@anthropic-ai/sdk';
import { askCoach } from './coach';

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

// ── AI COACH ──────────────────────────────────────────────────────────────
// Free-form on-the-bank questions → Claude. The API key is a Firebase secret
// (set with: firebase functions:secrets:set ANTHROPIC_API_KEY) and never
// reaches the browser. Every call costs money, so the endpoint is limited to
// NovaCast's own origins, capped in size, and rate-limited per IP.


const COACH_ALLOWED_ORIGINS = new Set([
  'https://novacast-26e4c.web.app',
  'https://novacast-26e4c.firebaseapp.com',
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
