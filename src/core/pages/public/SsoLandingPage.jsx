import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { setCoreToken, setCoreUser } from "../../api/coreClient.js";
import { coreRoleHomePath } from "../../api/coreAuth.js";
import { b64decode } from "../../api/crossApp.js";

// ---------------------------------------------------------------------------
// /sso — single sign-on hand-off landing.
//
// When the Super Admin clicks "Open module" (or a Programme on the public site),
// the GBSKS app navigates here on the destination app with three query params:
//   token : the live CORE access token
//   u     : a base64 user snapshot (so we need no extra round-trip)
//   to    : the in-app path to land on after sign-in
//
// We adopt the session, then redirect. With no token we simply fall through to
// the normal login — so the route is always safe to visit directly.
// ---------------------------------------------------------------------------
export default function SsoLandingPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    const token = params.get("token");
    const to = params.get("to");
    const user = b64decode(params.get("u"));

    if (!token) {
      navigate("/", { replace: true });
      return;
    }

    setCoreToken(token);
    if (user) setCoreUser(user);
    const dest = to || coreRoleHomePath(user) || "/";
    navigate(dest, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
      <div className="text-center">
        {error ? (
          <>
            <p className="text-destructive font-medium">{error}</p>
            <button
              onClick={() => navigate("/", { replace: true })}
              className="mt-4 rounded-md bg-emerald-600 text-white px-4 py-2 text-sm font-semibold"
            >
              Go to home
            </button>
          </>
        ) : (
          <>
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
            <p className="mt-4 text-muted-foreground">Signing you in…</p>
          </>
        )}
      </div>
    </div>
  );
}
