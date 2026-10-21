import type { CapacitorConfig } from '@capacitor/cli';

// Android shell around the same Vite build the Firebase-hosted PWA ships.
// The web app is the product; this file only describes how it is packaged.
// No secrets live here — VITE_* values are baked in at `vite build` time from
// the developer's local .env, exactly as for the web deployment.
const config: CapacitorConfig = {
  // Permanent once published to Google Play — change before the first upload if needed.
  appId: 'dev.orionae.novacast',
  appName: 'NovaCast',
  webDir: 'dist/public',
  backgroundColor: '#070B14',
  android: {
    // Only https APIs are used; keep cleartext off.
    allowMixedContent: false,
  },
  plugins: {
    // Capacitor 8 draws edge-to-edge; the CSS uses env(safe-area-inset-*) so
    // headers and the bottom nav clear the status bar and gesture bar.
    SystemBars: {
      insetsHandling: 'css',
      style: 'DARK',
    },
  },
};

export default config;
