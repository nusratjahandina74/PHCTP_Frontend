import axios from "axios";
import { API_BASE_URL } from "../../api/baseUrl.js";

// ---------------------------------------------------------------------------
// Core (enterprise) API client — Province P3.
//
// A DEDICATED axios instance for the central/core + training + medical APIs.
// It is intentionally SEPARATE from the school api/client.js so the two can
// never interfere (zero-regression): the school client keeps its own token
// store and refreshes against /auth/refresh, while this one refreshes against
// /core/auth/refresh.
//
// The SAME core access token authenticates /api/core/*, /api/training/* and
// /api/medical/* — the backend resolves the project from the URL + the caller's
// own project. So every enterprise portal shares this one client.
// ---------------------------------------------------------------------------

const CORE_USER_KEY = "coreUser";
const CORE_ROLE_KEY = "coreRole";
const CORE_TOKEN_KEY = "coreAccessToken";

// sessionStorage keeps the token across F5 and drops it when the tab closes.
const readToken = () => {
  try { return sessionStorage.getItem(CORE_TOKEN_KEY); } catch { return null; }
};

let accessToken = readToken();
let inflight = null;
let cachedUser = null;

export const getCoreToken = () => accessToken;
export const setCoreToken = (token) => {
  accessToken = token || null;
  try {
    if (accessToken) sessionStorage.setItem(CORE_TOKEN_KEY, accessToken);
    else sessionStorage.removeItem(CORE_TOKEN_KEY);
  } catch { /* storage unavailable — memory copy still works */ }
};
export const clearCoreToken = () => { setCoreToken(null); inflight = null; };

export const setCoreUser = (user) => {
  cachedUser = user || null;
  try {
    if (user) {
      localStorage.setItem(CORE_USER_KEY, JSON.stringify(user));
      if (user.role) localStorage.setItem(CORE_ROLE_KEY, user.role);
    } else {
      localStorage.removeItem(CORE_USER_KEY);
      localStorage.removeItem(CORE_ROLE_KEY);
    }
  } catch { /* storage unavailable — memory copy still works */ }
};

export const getCoreUser = () => {
  if (cachedUser) return cachedUser;
  try {
    const raw = localStorage.getItem(CORE_USER_KEY);
    if (!raw || raw === "undefined" || raw === "null") return null;
    cachedUser = JSON.parse(raw);
    return cachedUser;
  } catch {
    try { localStorage.removeItem(CORE_USER_KEY); } catch { /* ignore */ }
    return null;
  }
};

export const getCoreRole = () => {
  const user = getCoreUser();
  if (user?.role) return user.role;
  try { return localStorage.getItem(CORE_ROLE_KEY); } catch { return null; }
};

export const isCoreLoggedIn = () => !!getCoreToken() || !!getCoreUser();

const core = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 120000,
  withCredentials: true,
});

const isCoreAuthUrl = (url = "") => /\/core\/auth\/(login|refresh|logout)/.test(url);
const hasCoreSessionHint = () => !!getCoreUser();

const doCoreRefresh = async () => {
  const { data } = await core.post("/core/auth/refresh");
  return data?.token || data?.accessToken;
};

const endCoreSession = () => {
  clearCoreToken();
  setCoreUser(null);
};

core.interceptors.request.use(
  async (config) => {
    let token = getCoreToken();
    if (!token && !isCoreAuthUrl(config.url) && hasCoreSessionHint()) {
      try { token = await refreshCoreToken(); } catch { /* 401 handler below ends the session */ }
    }
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error),
);

core.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const authCall = isCoreAuthUrl(originalRequest?.url);

    if (error.response?.status === 401 && !authCall && !originalRequest?._retry) {
      originalRequest._retry = true;
      try {
        const newToken = await refreshCoreToken();
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return core(originalRequest);
      } catch (refreshError) {
        // Only a real 401 ends the session. A network error, timeout or 5xx
        // (e.g. Render waking up) leaves the user signed in.
        if (refreshError?.response?.status !== 401) return Promise.reject(refreshError);
        endCoreSession();
        if (window.location.pathname !== "/login") window.location.href = "/login";
        return Promise.reject(error);
      }
    }

    if (error.response?.status === 401 && (authCall || originalRequest?._retry)) {
      endCoreSession();
      if (!String(originalRequest?.url || "").includes("/core/auth/login") && window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

// Single-flight refresh: the server rotates the refresh cookie on every use, so
// two parallel refreshes would invalidate each other and log the user out.
export const refreshCoreToken = (fn = doCoreRefresh) => {
  if (!inflight) {
    inflight = Promise.resolve()
      .then(fn)
      .then((token) => {
        if (!token) throw new Error("refresh returned no token");
        setCoreToken(token);
        return token;
      })
      .finally(() => { inflight = null; });
  }
  return inflight;
};

export default core;
