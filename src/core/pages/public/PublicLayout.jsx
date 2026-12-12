import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Menu, X, Phone, Mail, MapPin, LogIn, Facebook, Youtube, Twitter, Linkedin, Globe, ChevronDown, MessageCircle,
} from "lucide-react";
import { cn } from "../../../lib/utils";
import ThemeToggle from "../../../components/ThemeToggle";
import pub from "../../api/publicApi.js";
import { crossAppUrl, isSameApp } from "../../api/crossApp.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { useLang, LanguageToggle } from "../../context/LanguageContext.jsx";

// ---------------------------------------------------------------------------
// Public website shell (themeable header + footer, emerald by default). Every label, link and contact
// detail is driven by the backend (org profile + enabled projects from
// /api/public/*) and the EN/বাংলা dictionary — nothing here is hard-coded.
//
// The top bar / navbar / footer colours come from org.topBarColor / navbarColor /
// footerColor (defaults: white / #047857 / #065f46) and keep readable text in
// BOTH light and dark mode. The footer
// can show a CMS-uploaded photo (org.footer.backgroundImage) under a soft
// emerald gradient overlay.
// ---------------------------------------------------------------------------

const PROGRAMME_KEYS = ["school", "training", "medical"];
const PROJECT_LABEL_KEY = { school: "prog.school", training: "prog.training", medical: "prog.medical" };
// Each programme is its OWN standalone app. On the GBSKS website these links
// jump to that app's URL (carrying an SSO hand-off when the Super Admin is
// signed in); inside a programme app the link stays in-app. The target "/" is
// that app's root, which redirects to its dedicated landing page.
const PROJECT_PATH = { school: "/", training: "/", medical: "/" };

// This app's own brand identity. It lives in the Training (PHCTP) front-end and
// must NEVER inherit org.shortName from the shared Core database (which returns
// "GBSKS" and would overwrite the PHCTP brand title in the navbar/footer).
const BRAND_TITLE = "PHCTP";
const BRAND_INITIALS = "PH";

// Fallback WhatsApp number — used only when no WhatsApp number is saved in the
// dashboard (Organization Profile / Contact Page). The CMS value always wins.
const DEFAULT_WHATSAPP = "+8801747947947";

// Turn any Bangladeshi number format into the digits-only international shape
// wa.me needs:  017XXXXXXXX -> 88017XXXXXXXX, +88 017-47 947 947 -> 8801747947947
const toWaNumber = (raw, countryCode = "880") => {
  let d = String(raw || "").replace(/\D/g, ""); // strips +, spaces, dashes, brackets
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);                 // 00880… -> 880…
  if (d.startsWith(countryCode)) return d;                 // already international
  if (d.startsWith("0")) return `${countryCode}${d.slice(1)}`; // 017… -> 88017…
  if (d.length === 10 && d.startsWith("1")) return `${countryCode}${d}`; // 17… -> 8817…
  return d;
};

// ---------------------------------------------------------------------------
// Theme colours — editable from the Super Admin panel (Organization Profile /
// Website CMS > Theme Colors) and stored on the org profile as topBarColor,
// navbarColor and footerColor. Text colour flips between light/dark on its own.
// ---------------------------------------------------------------------------
const THEME_DEFAULTS = { topBarColor: "#ffffff", navbarColor: "#047857", footerColor: "#065f46" };
const cleanHex = (v, fallback) => {
  const s = String(v || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(s)) return `#${s.slice(1).split("").map((c) => c + c).join("")}`.toLowerCase();
  return fallback;
};
const isLightColor = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 >= 160;
};
const withAlpha = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

export default function PublicLayout() {
  const { org, phone: fmtPhone } = useOrgConfig();
  // CMS brand title wins when explicitly set; otherwise the local PHCTP brand.
  // org.shortName is deliberately NOT used here (it resolves to "GBSKS").
  const brandTitle = org?.cms?.brandTitle || BRAND_TITLE;
  const brandInitials = BRAND_INITIALS;
  const { t } = useLang();
  const [projects, setProjects] = useState([]);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Dynamic theme (org.topBarColor / navbarColor / footerColor) with safe defaults.
  const topBarColor = cleanHex(org.topBarColor, THEME_DEFAULTS.topBarColor);
  const navbarColor = cleanHex(org.navbarColor, THEME_DEFAULTS.navbarColor);
  const footerColor = cleanHex(org.footerColor, THEME_DEFAULTS.footerColor);
  const topLight = isLightColor(topBarColor);
  const navLight = isLightColor(navbarColor);
  const footLight = isLightColor(footerColor);

  const bar = topLight
    ? { wrap: "text-slate-700 border-b border-slate-200", icon: "text-emerald-700", link: "text-emerald-700 hover:text-emerald-900" }
    : { wrap: "text-white/90 border-b border-white/15", icon: "text-white", link: "text-white/90 hover:text-white" };
  const nv = navLight
    ? {
        text: "text-slate-900", border: "border-black/10", shadow: "shadow-slate-900/10",
        link: "text-slate-700 hover:text-slate-900 hover:bg-black/10", active: "text-slate-900 bg-black/10",
        group: "group-hover:bg-black/10 group-hover:text-slate-900",
        ctl: "!border-black/15 !bg-black/5 !text-slate-900 hover:!bg-black/10 hover:!text-slate-900",
        chip: "bg-black/10 text-slate-900",
        menuBtn: "text-slate-900 bg-black/5 hover:bg-black/10 border border-black/15",
      }
    : {
        text: "text-white", border: "border-white/15", shadow: "shadow-black/20",
        link: "text-white/90 hover:text-white hover:bg-white/15", active: "text-white bg-white/20",
        group: "group-hover:bg-white/15 group-hover:text-white",
        ctl: "!border-white/25 !bg-white/15 !text-white hover:!bg-white/25 hover:!text-white",
        chip: "bg-white/20 text-white",
        menuBtn: "text-white bg-white/15 hover:bg-white/25 border border-white/25",
      };
  const loginStyle = navLight
    ? { backgroundColor: "#0f172a", color: "#ffffff" }
    : { backgroundColor: "#ffffff", color: navbarColor };
  const mobileLoginStyle = navLight
    ? { backgroundColor: "#0f172a", color: "#ffffff" }
    : { backgroundColor: navbarColor, color: "#ffffff" };
  const ft = footLight
    ? { text: "text-slate-700", head: "text-slate-900", hover: "hover:text-slate-950", muted: "text-slate-600", social: "text-slate-700 hover:text-slate-950", border: "border-black/10", bar: "bg-black/5", chip: "bg-black/10 text-slate-900" }
    : { text: "text-white/90", head: "text-white", hover: "hover:text-white", muted: "text-white/70", social: "text-white/80 hover:text-white", border: "border-white/15", bar: "bg-black/20", chip: "bg-white/20 text-white" };
  const navCls = ({ isActive }) =>
    cn("px-3 py-2 text-sm font-medium rounded-md transition-colors", isActive ? nv.active : nv.link);

  useEffect(() => {
    pub.get("/projects").then(({ data }) => setProjects(data?.items || [])).catch(() => {});
  }, []);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  const enabled = new Set(projects.map((p) => p.key));
  const programmeKeys = PROGRAMME_KEYS.filter((k) => projects.length === 0 || enabled.has(k));
  const programmeLinks = programmeKeys.map((k) => ({
    key: k,
    label: t(PROJECT_LABEL_KEY[k]),
    href: crossAppUrl(k, PROJECT_PATH[k]),
    external: !isSameApp(k),
  }));

  // Context-aware login: each programme landing page opens its own dedicated
  // login portal. The main website uses the Core login (Super Admin / Branch
  // Admin / Donor). Project portals deliberately have NO self-registration.
  const path = location.pathname;
  const isTraining = path.startsWith("/site/training");
  const isMedical = path.startsWith("/site/medical");
  const loginRoute = isTraining ? "/training-login" : isMedical ? "/medical-login" : "/core-login";

  // Footer is 100% CMS-editable data (org.footer) with a safe dictionary fallback
  // so the site never renders an empty footer on a cold backend.
  const footer = org.footer || {};
  const quickLinks = footer.quickLinks?.length
    ? footer.quickLinks
    : [
        { label: t("footer.courses"), link: "/site/courses" },
        { label: t("footer.findDoctor"), link: "/site/doctors" },
        { label: t("footer.branchLocator"), link: "/site/branches" },
        { label: t("footer.admission"), link: "/site/apply" },
        { label: t("footer.donate"), link: "/site/donate" },
        { label: t("footer.verify"), link: "/site/verify" },
      ];
  const footerAbout = footer.aboutText || org.about;
  const copyright = footer.copyright || `© ${new Date().getFullYear()} ${org.name || "GBSKS"}. All rights reserved.`;
  const showSocial = footer.showSocial !== false;
  const footerBg = String(footer.backgroundImage || "").trim();

  // Resolve a CMS quick-link to a real in-app route (or an external URL).
  const resolveLink = (link) => {
    const l = String(link || "").trim();
    if (!l) return "/site";
    if (/^(https?:)?\/\//i.test(l)) return l;
    if (/^\/(site|school|verify)(\/|$|\?)/.test(l)) return l;
    return `/site${l.startsWith("/") ? l : `/${l}`}`;
  };
  const isExternal = (link) => /^(https?:)?\/\//i.test(String(link || "").trim());

  const navLinks = [
    { to: "/site", label: t("nav.home"), end: true },
    { to: "/site/courses", label: t("footer.courses") },
    { to: "/site/branches", label: t("nav.branches") },
    { to: "/site/about", label: t("nav.about") },
    { to: "/site/gallery", label: t("nav.gallery") },
    { to: "/site/contact", label: t("nav.contact") },
  ];

  const socials = [
    [org.socialLinks?.facebook, Facebook],
    [org.socialLinks?.youtube, Youtube],
    [org.socialLinks?.twitter, Twitter],
    [org.socialLinks?.linkedin, Linkedin],
  ].filter(([url]) => url);

  const waCountryCode = String(org.defaultPhonePrefix || "+880").replace(/\D/g, "") || "880";
  const waNumber = toWaNumber(org.whatsapp || DEFAULT_WHATSAPP, waCountryCode);

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-background text-foreground">
      {/* Contact strip (white by default, colour from the CMS) */}
      <div className={cn("hidden md:block text-xs", bar.wrap)} style={{ backgroundColor: topBarColor }}>
        <div className="mx-auto max-w-7xl px-4 h-9 flex items-center gap-4">
          {org.phone && <span className="flex items-center gap-1.5"><Phone className={cn("h-3.5 w-3.5", bar.icon)} /> {fmtPhone(org.phone)}</span>}
          {org.email && <span className="flex items-center gap-1.5"><Mail className={cn("h-3.5 w-3.5", bar.icon)} /> {org.email}</span>}
          <div className="ml-auto flex items-center gap-3">
            {socials.map(([url, Icon], i) => (
              <a key={i} href={url} target="_blank" rel="noreferrer" className={cn("opacity-90 hover:opacity-100", bar.link)}>
                <Icon className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Sticky top navbar (colour from the CMS) */}
      <header className={cn("sticky top-0 z-50 border-b shadow-md", nv.text, nv.border, nv.shadow)} style={{ backgroundColor: navbarColor }}>
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center gap-3">
          <Link to="/site" className="flex items-center gap-2 min-w-0">
            {org.logoUrl ? (
              <img src={org.logoUrl} alt={brandTitle} className="h-9 w-9 rounded-full object-cover overflow-hidden shrink-0" />
            ) : (
              <div className={cn("h-9 w-9 rounded-full flex items-center justify-center font-bold shrink-0 overflow-hidden", nv.chip)}>
                {brandInitials}
              </div>
            )}
            <div className="font-bold truncate">{brandTitle}</div>
          </Link>

          {/* Center links */}
          <nav className="hidden lg:flex items-center gap-1 mx-auto">
            <NavLink to="/site" end className={navCls}>{t("nav.home")}</NavLink>
            <div className="relative group">
              <button type="button" className={cn("flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-colors bg-transparent", nv.link, nv.group)}>
                {t("nav.programmes")} <ChevronDown className="h-4 w-4 opacity-80" />
              </button>
              <div className="absolute left-0 top-full pt-2 hidden group-hover:block">
                <div className="w-60 rounded-lg border bg-popover text-popover-foreground shadow-lg p-1">
                  {programmeLinks.map((l) => (
                    l.external ? (
                      <a key={l.key} href={l.href} className="block rounded-md px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground">
                        {l.label}
                      </a>
                    ) : (
                      <Link key={l.key} to={l.href} className="block rounded-md px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground">
                        {l.label}
                      </Link>
                    )
                  ))}
                </div>
              </div>
            </div>
            {navLinks.slice(1).map((l) => (
              <NavLink key={l.to} to={l.to} className={navCls}>{l.label}</NavLink>
            ))}
          </nav>

          {/* Right actions */}
          <div className="ml-auto lg:ml-0 flex items-center gap-2">
            <LanguageToggle className={nv.ctl} />
            <ThemeToggle className={nv.ctl} />
            <Link to={loginRoute} className="inline-flex items-center gap-1.5 rounded-md px-3 h-9 text-sm font-semibold whitespace-nowrap hover:opacity-90" style={loginStyle}>
              <LogIn className="h-4 w-4 shrink-0" /> <span className="whitespace-nowrap">{t("nav.login")}</span>
            </Link>
            <button className={cn("lg:hidden rounded-md h-9 w-9 inline-flex items-center justify-center", nv.menuBtn)} onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute right-0 inset-y-0 w-72 bg-background text-foreground border-l p-4 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <span className="font-bold">{brandTitle}</span>
              <button onClick={() => setOpen(false)} aria-label="Close" className="rounded-md p-1 text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"><X className="h-5 w-5" /></button>
            </div>
            <NavLink to="/site" end className={mobileCls}>{t("nav.home")}</NavLink>
            <div className="px-3 pt-3 pb-1 text-xs uppercase text-muted-foreground">{t("nav.programmes")}</div>
            {programmeLinks.map((l) => (
              l.external ? (
                <a key={l.key} href={l.href} className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent">{l.label}</a>
              ) : (
                <NavLink key={l.key} to={l.href} className={mobileCls}>{l.label}</NavLink>
              )
            ))}
            <div className="my-2 border-t" />
            {navLinks.slice(1).map((l) => (
              <NavLink key={l.to} to={l.to} className={mobileCls}>{l.label}</NavLink>
            ))}
            <div className="mt-4 grid gap-2">
              <Link to={loginRoute} className="rounded-md px-3 py-2 text-sm font-semibold text-center whitespace-nowrap hover:opacity-90" style={mobileLoginStyle}>{t("nav.login")}</Link>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-md border px-3 py-2">
              <span className="text-sm font-medium">Language</span>
              <LanguageToggle />
            </div>
            <div className="mt-2 flex items-center justify-between rounded-md border px-3 py-2">
              <span className="text-sm font-medium">Theme</span>
              <ThemeToggle />
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer (colour from the CMS + optional CMS background photo) */}
      <footer className={cn("relative isolate overflow-hidden mt-16", ft.text)} style={{ backgroundColor: footerColor }}>
        {/* Optional CMS footer photo (org.footer.backgroundImage), gently visible
            under a semi-transparent gradient of the footer colour so all text stays readable. */}
        {footerBg && (
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-cover bg-center"
            style={{ backgroundImage: `url("${footerBg}")` }}
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ backgroundImage: `linear-gradient(to bottom, ${withAlpha(footerColor, 0.88)}, ${withAlpha(footerColor, 0.85)}, ${withAlpha(footerColor, 0.9)})` }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              {org.logoUrl ? (
                <img src={org.logoUrl} alt={brandTitle} className="h-9 w-9 rounded-full object-cover overflow-hidden shrink-0" />
              ) : (
                <div className={cn("h-9 w-9 rounded-full flex items-center justify-center font-bold shrink-0 overflow-hidden", ft.chip)}>
                  {brandInitials}
                </div>
              )}
              <span className={cn("font-bold", ft.head)}>{brandTitle}</span>
            </div>
            {footerAbout && <p className="text-sm leading-relaxed">{footerAbout}</p>}
            {org.registrationNo && <p className={cn("text-xs mt-3", ft.muted)}>Reg. No: {org.registrationNo}</p>}
            {showSocial && socials.length > 0 && (
              <div className="mt-4 flex items-center gap-3">
                {socials.map(([url, Icon], i) => (
                  <a key={i} href={url} target="_blank" rel="noreferrer" className={ft.social}><Icon className="h-4 w-4" /></a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className={cn("font-semibold mb-3", ft.head)}>{t("footer.programmes")}</h4>
            <ul className="space-y-2 text-sm">
              {programmeLinks.map((l) => (
                <li key={l.key}>
                  {l.external
                    ? <a href={l.href} className={ft.hover}>{l.label}</a>
                    : <Link to={l.href} className={ft.hover}>{l.label}</Link>}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className={cn("font-semibold mb-3", ft.head)}>{t("footer.quickLinks")}</h4>
            <ul className="space-y-2 text-sm">
              {quickLinks.map((l, i) => (
                <li key={`${l.link}-${i}`}>
                  {isExternal(l.link)
                    ? <a href={l.link} target="_blank" rel="noreferrer" className={ft.hover}>{l.label}</a>
                    : <Link to={resolveLink(l.link)} className={ft.hover}>{l.label}</Link>}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className={cn("font-semibold mb-3", ft.head)}>{t("footer.contact")}</h4>
            <ul className="space-y-2 text-sm">
              {org.address && <li className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-0.5 shrink-0" /> <span>{org.address}</span></li>}
              {org.phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> <span>{fmtPhone(org.phone)}</span></li>}
              {org.hotline && <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> <span>{fmtPhone(org.hotline)} (Hotline)</span></li>}
              {org.email && <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> <span>{org.email}</span></li>}
              {org.website && <li className="flex items-center gap-2"><Globe className="h-4 w-4" /> <span>{org.website}</span></li>}
            </ul>
          </div>
        </div>
        <div className={cn("relative border-t", ft.border, ft.bar)}>
          <div className="mx-auto max-w-7xl px-4 py-4 text-xs flex flex-col sm:flex-row items-center gap-2 justify-between">
            <span>{copyright}</span>
            <span className="flex items-center gap-3">
              <Link to="/site/transparency" className={ft.hover}>{t("nav.transparency")}</Link>
              <Link to="/site/contact" className={ft.hover}>{t("nav.contact")}</Link>
              <Link to="/site/verify" className={ft.hover}>{t("footer.verify")}</Link>
            </span>
          </div>
        </div>
      </footer>

      {/* Floating green WhatsApp button — CMS-controlled number, site-wide. */}
      {waNumber && (
        <motion.a
          href={`https://wa.me/${waNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/30 hover:bg-[#1ebe5a]"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.4 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
        >
          <span className="pointer-events-none absolute inset-0 rounded-full bg-[#25D366] opacity-30 animate-ping" />
          <MessageCircle className="relative h-7 w-7" />
        </motion.a>
      )}
    </div>
  );
}

const mobileCls = ({ isActive }) =>
  cn("rounded-md px-3 py-2 text-sm font-medium", isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent");
