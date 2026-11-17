// OpenStreetMap (Overpass) lookups, run on the server.
//
// Why: phones calling the free Overpass servers directly kept failing ("Can I
// fish here?" never answered). From the server we can try several Overpass
// servers in turn with longer timeouts, and cache answers. Only two fixed
// query shapes are allowed (no free-form queries), built here from numbers.

const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

export type OsmKind = 'access' | 'names';

export function buildQuery(kind: OsmKind, lat: number, lon: number, r: number): string {
  const ll = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  if (kind === 'access') {
    const near = `(around:${Math.round(r)},${ll})`;
    return `[out:json][timeout:25];
is_in(${ll})->.a;
(area.a["leisure"~"^(park|nature_reserve)$"]["name"];area.a["boundary"="protected_area"]["name"];area.a["landuse"="recreation_ground"]["name"];)->.p;
.p out tags;
(nwr["leisure"="fishing"]${near};nwr["man_made"="pier"]${near};nwr["leisure"="slipway"]${near};)->.f;
.f out tags;`;
  }
  const a = `(around:24000,${ll})`;
  return `[out:json][timeout:25];(way["natural"="water"]["name"]${a};relation["natural"="water"]["name"]${a};way["water"]["name"]${a};way["waterway"="riverbank"]["name"]${a};);out tags center;`;
}

export async function runOverpass(query: string, perServerMs = 25000): Promise<{ elements: unknown[]; server: string }> {
  let last = 'no_server';
  for (const url of SERVERS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), perServerMs);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'FishINtuition/1.0 (fishing app; server lookup)' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      if (!res.ok) { last = `${url} ${res.status}`; continue; }
      const data = await res.json() as { elements?: unknown[] };
      return { elements: data.elements ?? [], server: url };
    } catch (err) {
      last = `${url} ${err instanceof Error ? err.message : String(err)}`;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(last);
}
