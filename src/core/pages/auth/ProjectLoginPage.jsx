import { useState, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { coreLogin, coreRoleHomePath } from "../../api/coreAuth.js";
import { clearCoreToken, setCoreUser } from "../../api/coreClient.js";
import { setAccessToken } from "../../../api/tokenStore.js";

// ---------------------------------------------------------------------------
// Project-scoped login page. `scope` is sent to the backend so the login is
// restricted to that project's identities (and never falls back to the school
// login). Core login additionally shows a Donor self-registration tab.
// ---------------------------------------------------------------------------
export default function ProjectLoginPage({ scope, title, subtitle, accent = "emerald", showDonorRegister = false }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get("mode") === "register" ? "register" : "login");

  useEffect(() => {
    setMode(searchParams.get("mode") === "register" ? "register" : "login");
  }, [searchParams]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const accentBg = accent === "navy" ? "bg-slate-900 hover:bg-slate-800"
    : accent === "amber" ? "bg-amber-500 hover:bg-amber-400 text-slate-900"
    : "bg-emerald-600 hover:bg-emerald-700";

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const data = await coreLogin(email, password, scope);
      if (data?.scope === "core" && data?.token) {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("user");
        setAccessToken(null);
        navigate(coreRoleHomePath(data.user), { replace: true });
        return;
      }
      setError(data?.message || "Invalid credentials.");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const { donorRegister } = await import("../../api/coreAuth.js");
      const data = await donorRegister({ name, email, phone, password });
      if (data?.success) {
        setInfo("Donor account created. Please log in.");
        setMode("login");
        setPassword("");
      } else {
        setError(data?.message || "Registration failed.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-emerald-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-8 border border-slate-200 dark:border-gray-700">
        <div className="text-center mb-6">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-600 text-white mb-3">
            <LogIn className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{subtitle}</p>
        </div>

        {showDonorRegister && (
          <div className="flex rounded-lg bg-slate-100 dark:bg-gray-700 p-1 mb-6">
            <button
              type="button"
              onClick={() => { setMode("login"); setError(""); setInfo(""); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${mode === "login" ? "bg-white dark:bg-gray-600 text-emerald-700 dark:text-emerald-300 shadow" : "text-gray-500 dark:text-gray-400"}`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => { setMode("register"); setError(""); setInfo(""); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${mode === "register" ? "bg-white dark:bg-gray-600 text-emerald-700 dark:text-emerald-300 shadow" : "text-gray-500 dark:text-gray-400"}`}
            >
              Register as Donor
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 border border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800 text-sm">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800 text-sm">
            {info}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
              <input
                id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                placeholder="you@example.com" autoComplete="username" required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
              <div className="relative">
                <input
                  id="password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 pr-11 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  placeholder="••••••••" autoComplete="current-password" required
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className={`w-full ${accentBg} text-white font-bold py-2.5 px-4 rounded-lg shadow-md transition-colors disabled:opacity-60`}>
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Full Name</label>
              <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                placeholder="Your full name" required />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="remail" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
              <input id="remail" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                placeholder="you@example.com" required />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone (optional)</label>
              <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                placeholder="01XXXXXXXXX" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rpassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
              <input id="rpassword" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                placeholder="At least 8 chars with letters & numbers" required />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-lg shadow-md transition-colors disabled:opacity-60">
              {loading ? "Creating account..." : "Create Donor Account"}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link to="/site" className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
