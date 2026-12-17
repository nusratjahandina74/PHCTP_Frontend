import core, { setCoreToken, setCoreUser, getCoreUser, getCoreRole, clearCoreToken } from "./coreClient.js";

// ---------------------------------------------------------------------------
// Core identity/session helpers for the enterprise portals.
// ---------------------------------------------------------------------------

// Logs in through the UNIFIED gateway. `scope` (core | training | medical) is
// passed to the backend so project-scoped login portals never fall back to the
// school login. Returns the raw payload so the caller can tell a core login
// (scope === "core") from the federated school login.
export const coreLogin = async (email, password, scope) => {
  const res = await core.post("/core/auth/login", { email, password, scope });
  const data = res.data || {};
  if (data.scope === "core" && data.token) {
    setCoreToken(data.token);
    setCoreUser(data.user || null);
  }
  return data;
};

// Donor self-registration (public).
export const donorRegister = (payload) =>
  core.post("/public/donor/register", payload).then((r) => r.data);

export const coreLogout = () => {
  core.post("/core/auth/logout").catch(() => {});
  clearCoreToken();
  setCoreUser(null);
};

export const coreMe = async () => {
  try {
    const res = await core.get("/core/auth/me");
    const user = res.data?.user;
    if (user) setCoreUser(user);
    return user;
  } catch (error) {
    // Anything but 401 is temporary: keep using the stored user.
    const stored = getCoreUser();
    if (error.response?.status !== 401 && stored) return stored;
    throw error;
  }
};

// My Profile -> Change Password. Server verifies currentPassword, hashes + saves
// newPassword and clears mustChangePassword.
export const coreChangePassword = (currentPassword, newPassword) =>
  core.patch("/core/auth/change-password", { currentPassword, newPassword }).then((r) => r.data);

// My Profile -> Personal Information. Updates the logged-in identity's name +
// phone, then refreshes the stored user immediately so the header / dropdown
// show the new name without a reload.
export const coreUpdateProfile = async ({ name, phone }) => {
  const res = await core.patch("/core/auth/profile", { name, phone });
  const data = res.data || {};
  if (data.user) {
    setCoreUser({ ...(getCoreUser() || {}), ...data.user });
    try { window.dispatchEvent(new Event("core-user-updated")); } catch { /* non-browser */ }
  }
  return data;
};

export { getCoreUser, getCoreRole };

// The "home" path for a core role/project — mirrors the backend project mapping.
// This standalone app IS the PHCTP Training programme, so the project Super
// Admin (and every training role) lands on the unified /training console; there
// is no /core console here.
export const coreRoleHomePath = (user = getCoreUser()) => {
  if (!user) return "/login";
  const role = String(user.role || "").toLowerCase();
  const project = String(user.project || "").toLowerCase();

  if (role === "donor") return "/donor/dashboard";
  if (project === "medical" || ["medicaladmin", "doctor", "nurse", "pharmacist", "labtechnician", "receptionist", "patient"].includes(role)) return "/medical";
  return "/training";
};

// Convenience: is the current core user a donor?
export const isDonor = (user = getCoreUser()) => String(user?.role || "").toLowerCase() === "donor";

// ---------------- Donor dashboard & donation API --------------------------
export const getDonorProfile = () => core.get("/core/donor/profile").then((r) => r.data);
export const getDonorDonations = () => core.get("/core/donor/donations").then((r) => r.data);
export const getDonorImpact = () => core.get("/core/donor/impact").then((r) => r.data);
export const getDonationReceiptUrl = (id) => `${core.defaults?.baseURL || ""}/core/donor/donations/${id}/receipt`;
export const createDonorDonation = (payload) => core.post("/core/donor/donations", payload).then((r) => r.data);
export const initiateAamarPay = (donationId) => core.post(`/core/donor/donations/${donationId}/pay/aamarpay`).then((r) => r.data);
export const addDonationImpact = (donationId, payload) => core.post(`/core/donations/${donationId}/impact`, payload).then((r) => r.data);
