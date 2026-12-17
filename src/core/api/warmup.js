import { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../api/baseUrl.js";

// Cold-start helpers for a sleeping Render backend.
export const MAX_ATTEMPTS = 3;
export const backoffDelay = (attempt) => 2000 * 2 ** attempt; // 4s, 8s

// No response (network / CORS / timeout) or a gateway status = still waking up.
export const isColdError = (error) => {
  if (axios.isCancel(error)) return false;
  const status = error?.response?.status;
  return !status || [408, 502, 503, 504].includes(status);
};

let wakePromise = null;
export const wakeBackend = () => {
  if (!wakePromise) {
    wakePromise = axios
      .get(`${API_BASE_URL}/public/home`, { timeout: 60000 })
      .catch(() => { wakePromise = null; });
  }
  return wakePromise;
};

// Page-level safety net: if a load still fails after the per-request retries,
// run it again (10s, then every 20s) for as long as the page stays open.
export const useColdRetry = () => {
  const [round, setRound] = useState(0);
  const [failedRound, setFailedRound] = useState(null);
  useEffect(() => {
    if (failedRound === null) return undefined;
    const id = setTimeout(() => setRound(failedRound + 1), failedRound ? 20000 : 10000);
    return () => clearTimeout(id);
  }, [failedRound]);
  return [round, setFailedRound];
};
