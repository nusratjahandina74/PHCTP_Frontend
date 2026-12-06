// Single source of truth for the backend URL, per standalone GBSKS app.
// Used by api/client.js AND the public landing page, so they can never disagree.
//
// This file is IDENTICAL in all four apps; the differences live in each app's
// frontend/.env through three variables:
//   VITE_API_BASE_URL       -> the app's own backend (local port 5001-5004, or its Vercel URL)
//   VITE_API_LOCAL_FALLBACK -> used only when VITE_API_BASE_URL is missing on localhost
//   VITE_API_PROD_FALLBACK  -> used only when VITE_API_BASE_URL is missing in production
const normalize = (raw) => {
  const base = String(raw || "").trim().replace(/\/+$/, "");
  if (!base) return "";
  return base.endsWith("/api") ? base : `${base}/api`;
};

const PROD_FALLBACK = normalize(import.meta.env.VITE_API_PROD_FALLBACK) || "https://gfmsc-backend.onrender.com/api";
const LOCAL_FALLBACK = normalize(import.meta.env.VITE_API_LOCAL_FALLBACK) || "http://localhost:5001/api";

const isLocalHost = () =>
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

const resolveBaseUrl = () => {
  const fromEnv = normalize(import.meta.env.VITE_API_BASE_URL);
  // A deployed site can never reach a visitor's own localhost, so ignore such a
  // value in production; locally we honour it (it points at this app's backend).
  if (fromEnv && (isLocalHost() || !/localhost|127\.0\.0\.1/.test(fromEnv))) return fromEnv;
  if (isLocalHost()) return LOCAL_FALLBACK;
  return PROD_FALLBACK;
};

export const API_BASE_URL = resolveBaseUrl();

// Render's free plan puts the server to sleep when idle; the first request then
// takes ~30-60s. Pinging /health as soon as the app opens starts the wake-up
// immediately, in the background.
export const wakeBackend = () => {
  try {
    fetch(`${API_BASE_URL}/health`, { method: "GET", cache: "no-store" }).catch(() => {});
  } catch {
    /* ignore */
  }
};
