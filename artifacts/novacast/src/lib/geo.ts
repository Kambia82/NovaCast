// Shared geolocation helpers.
//
// Why this exists: every getCurrentPosition() error callback in the app used to
// assume the failure was a permission denial and show "Location permission
// denied" — even when the real GeolocationPositionError.code was 2
// (POSITION_UNAVAILABLE, common on mobile / weak GPS) or 3 (TIMEOUT), or when
// the page simply wasn't a secure context (opening the LAN dev URL over http on
// a phone). Users saw "denied" with permission actually granted. These helpers
// give an accurate, code-specific message and a real timeout so a slow fix
// doesn't hang forever.
//
// In the native apps, getPosition() goes through @capacitor/geolocation so the
// runtime permission prompt, "denied", and "location services off" are all
// handled natively and reported with platform-specific guidance.

import { isNative, permissionSettingsHint } from './platform';

export const GEO_OPTS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 60000,
};

export interface Coords { lat: number; lon: number }

/**
 * Reason a location request can't even be attempted. Returns null when it's
 * worth calling getCurrentPosition(). Call this before showing the GPS spinner.
 */
export function geoPreflightError(): string | null {
  if (isNative) return null; // the native plugin handles its own availability
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return 'This device or browser has no location support. Search for a place instead.';
  }
  // Geolocation is only available in a secure context. localhost counts;
  // http://<lan-ip> (e.g. from the dev QR code) does not.
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return 'Location needs a secure (https) connection. Open the deployed https link rather than a local http address, then try again.';
  }
  return null;
}

/** Map a GeolocationPositionError to an honest, specific message. */
export function geoErrorMessage(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err
    ? (err as { code?: number }).code
    : undefined;
  switch (code) {
    case 1: // PERMISSION_DENIED
      return isNative
        ? `Location permission is off for NovaCast. Allow it in ${permissionSettingsHint('Location')} — or search for a place instead.`
        : 'Location access is blocked for this site. Enable it in your browser/site settings, then try again — or search for a place instead.';
    case 2: // POSITION_UNAVAILABLE
      return "Your device couldn't get a location fix right now (no GPS/network signal). Move to open sky or search for a place instead.";
    case 3: // TIMEOUT
      return 'Locating timed out. Try again, or search for a place instead.';
    default:
      return "Couldn't get your location. Try again, or search for a place instead.";
  }
}

/** Translate a @capacitor/geolocation failure into the same honest messages. */
function nativeErrorMessage(err: unknown): string {
  const msg = String((err as { message?: string })?.message ?? err ?? '');
  if (/denied|permission/i.test(msg)) return geoErrorMessage({ code: 1 });
  if (/disabled|not enabled|services/i.test(msg)) {
    return 'Location services are turned off on this phone. Turn on Location in quick settings, then try again — or search for a place instead.';
  }
  if (/timeout|timed out/i.test(msg)) return geoErrorMessage({ code: 3 });
  if (/unavailable/i.test(msg)) return geoErrorMessage({ code: 2 });
  return geoErrorMessage(undefined);
}

async function getNativePosition(opts: PositionOptions): Promise<GeolocationPosition> {
  const { Geolocation } = await import('@capacitor/geolocation');
  let perm = await Geolocation.checkPermissions().catch(() => null);
  if (!perm || (perm.location !== 'granted' && perm.coarseLocation !== 'granted')) {
    perm = await Geolocation.requestPermissions().catch((e) => { throw new Error(nativeErrorMessage(e)); });
  }
  if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
    throw new Error(geoErrorMessage({ code: 1 }));
  }
  try {
    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: opts.enableHighAccuracy ?? true,
      timeout: opts.timeout ?? 15000,
      maximumAge: opts.maximumAge ?? 60000,
    });
    return pos as unknown as GeolocationPosition;
  } catch (e) {
    throw new Error(nativeErrorMessage(e));
  }
}

/**
 * Promisified getCurrentPosition with the shared options and preflight checks.
 * Rejects with an Error whose message is already user-facing.
 */
export function getPosition(opts: PositionOptions = GEO_OPTS): Promise<GeolocationPosition> {
  if (isNative) return getNativePosition(opts);
  return new Promise((resolve, reject) => {
    const pre = geoPreflightError();
    if (pre) { reject(new Error(pre)); return; }
    navigator.geolocation.getCurrentPosition(
      resolve,
      (err) => reject(new Error(geoErrorMessage(err))),
      opts,
    );
  });
}

/**
 * True only when location was already granted earlier — lets a screen load
 * local conditions automatically without ever triggering a permission prompt
 * on open. Unknown => false (the user taps a button instead).
 */
export async function locationAlreadyGranted(): Promise<boolean> {
  try {
    if (isNative) {
      const { Geolocation } = await import('@capacitor/geolocation');
      const p = await Geolocation.checkPermissions();
      return p.location === 'granted' || p.coarseLocation === 'granted';
    }
    if (!navigator.permissions?.query) return false;
    const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
    return status.state === 'granted';
  } catch {
    return false;
  }
}
