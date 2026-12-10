import { useEffect } from "react";
import ProjectLoginPage from "./ProjectLoginPage.jsx";

// PHCTP login — Super Admin, Branch Admins and Donors only.
// The `scope=core` sent to the backend ensures this never falls back to the
// school login. Branded strictly as PHCTP (never GBSKS).
const BRAND = {
  code: "PHCTP",
  logoText: "PH",
  title: "PHCTP",
  subtitle: "Vocational Training Project",
};

// Circular "PH" logo badge, pinned top-left so it never disturbs the layout
// of the shared login form below.
function BrandBadge() {
  return (
    <div className="fixed top-4 left-4 z-20 flex items-center gap-3">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-lg font-bold tracking-wide text-white shadow-md ring-2 ring-emerald-200"
        aria-label={BRAND.code + " logo"}
      >
        {BRAND.logoText}
      </div>
      <div className="leading-tight">
        <div className="text-base font-bold text-emerald-700">{BRAND.title}</div>
        <div className="text-xs text-gray-500">{BRAND.subtitle}</div>
      </div>
    </div>
  );
}

export default function CoreLoginPage() {
  // Keep the browser tab title on-brand too (restored on unmount).
  useEffect(() => {
    const prev = document.title;
    document.title = BRAND.title + " Login — " + BRAND.subtitle;
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <>
      <BrandBadge />
      <ProjectLoginPage
        scope="core"
        title={BRAND.title}
        subtitle={BRAND.subtitle}
        accent="emerald"
        showDonorRegister
      />
    </>
  );
}
