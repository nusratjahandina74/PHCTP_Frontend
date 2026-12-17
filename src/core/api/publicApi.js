import axios from "axios";
import { API_BASE_URL } from "../../api/baseUrl.js";
import { MAX_ATTEMPTS, backoffDelay, isColdError, wakeBackend } from "./warmup.js";

// Public (unauthenticated) website API — /api/public/*.
// No auth header, no cookies required; used by the NGO landing site and by the
// public QR verification pages.
const pub = axios.create({
  baseURL: `${API_BASE_URL}/public`,
  headers: { "Content-Type": "application/json" },
  timeout: 60000,
});

// Retry GETs only (never re-send a form POST) while the backend is waking up.
pub.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  const isGet = String(config?.method || "").toLowerCase() === "get";
  const attempt = (config?._attempt || 0) + 1;
  if (!isGet || attempt >= MAX_ATTEMPTS || !isColdError(error)) return Promise.reject(error);
  config._attempt = attempt;
  await new Promise((resolve) => setTimeout(resolve, backoffDelay(attempt)));
  return pub(config);
});

wakeBackend();

export default pub;
