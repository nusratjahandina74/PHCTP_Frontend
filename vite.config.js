import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// NOTE: VITE_API_BASE_URL must come from .env (dev) / .env.production (prod
// build) — do NOT hardcode it here via `define`. A `define` override would
// force-replace import.meta.env.VITE_API_BASE_URL at build time in every mode,
// making the .env files pointless and silently sending local dev traffic to a
// production backend.
//
// The dev/preview PORT is per standalone app (5173 GBSKS · 5174 GFMSC ·
// 5175 PHCTP · 5176 PHCP) so all four can run at once; it is read from
// VITE_PORT in each app's frontend/.env.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.VITE_PORT || 5173);

  return {
    plugins: [react()],
    server: { port, strictPort: false, host: true },
    preview: { port },
  };
});
