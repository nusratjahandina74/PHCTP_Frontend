import { getCoreToken, getCoreUser } from "./coreClient.js";

// ---------------------------------------------------------------------------
// Cross-app navigation + single sign-on (SSO) hand-off.
//
// The GBSKS platform is split into FOUR independently deployed apps:
//   core (GBSKS) 5173 | school (GFMSC) 5174 | training (PHCTP) 5175 | medical (PHCP) 5176
//
// Each frontend knows every app's URL from its own .env, so clicking a
// "Programme" on the public site (or "Open module" in the Super Admin console)
// jumps straight to the right standalone app. When the visitor already holds a
// live CORE session, the access token + a compact user snapshot are appended to
// the hand-off URL — the destination app adopts the session instantly, so the
// Super Admin never has to log in a second time.
// ---------------------------------------------------------------------------

export const APP_URLS = {
  core: import.meta.env.VITE_CORE_URL || "",
  school: import.meta.env.VITE_SCHOOL_URL || "",
  training: import.meta.env.VITE_TRAINING_URL || "",
  medical: import.meta.env.VITE_MEDICAL_URL || "",
};

// This app's own key (core | school | training | medical) — set per standalone app.
export const SELF_KEY = String(import.meta.env.VITE_APP_KEY || "core").toLowerCase();

const trim = (u) => String(u || "").trim().replace(/\/+$/, "");

const b64encode = (value) => {
  try {
    return btoa(unescape(encodeURIComponent(JSON.stringify(value))));
  } catch {
    return "";
  }
};

export const b64decode = (value) => {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(String(value || "")))));
  } catch {
    return null;
  }
};

export const appUrl = (key) => trim(APP_URLS[key]);

// True when the target app is THIS app (i.e. the URL resolves to our own origin,
// or no URL was configured) — then we keep the navigation internal.
export const isSameApp = (key) => {
  if (key === SELF_KEY) return true;
  const base = appUrl(key);
  if (!base || typeof window === "undefined") return true;
  try {
    return new URL(base).origin === window.location.origin;
  } catch {
    return false;
  }
};

// Builds the destination URL for a module:
//   * same app           -> an in-app path (React Router <Link>)
//   * other app, no user -> the plain app URL (visitor logs in there)
//   * other app + session-> the app's /sso page carrying the token + user snapshot
export const crossAppUrl = (key, path = "/") => {
  const clean = path && path.startsWith("/") ? path : `/${path || ""}`;
  const base = appUrl(key);
  if (!base || isSameApp(key)) return clean;

  const token = getCoreToken();
  const user = getCoreUser();
  if (!token || !user) return `${base}${clean}`;

  const params = new URLSearchParams({ token, to: clean, u: b64encode(user) });
  return `${base}/sso?${params.toString()}`;
};

// Convenience wrappers used by the website nav + Super Admin console.
export const moduleUrl = {
  school: (path = "/") => crossAppUrl("school", path),
  training: (path = "/") => crossAppUrl("training", path),
  medical: (path = "/") => crossAppUrl("medical", path),
  core: (path = "/") => crossAppUrl("core", path),
};

// Programmes shown on the public GBSKS website → their standalone home paths.
export const PROGRAMME_TARGETS = {
  school: { key: "school", path: "/" },
  training: { key: "training", path: "/" },
  medical: { key: "medical", path: "/" },
};

export default { APP_URLS, SELF_KEY, appUrl, isSameApp, crossAppUrl, moduleUrl, b64decode };
