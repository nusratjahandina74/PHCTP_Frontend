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
// Public website shell (navy header + footer). Every label, link and contact
// detail is driven by the backend (org profile + enabled projects from
// /api/public/*) and the EN/বাংলা dictionary — nothing here is hard-coded.
//
// The header/footer use a fixed Deep Navy palette (slate-900 / slate-950) so
// they stay crisp white-on-navy in BOTH light and dark mode; brand actions use
// emerald and high-contrast amber so no control ever blends into the page.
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

  const waNumber = String(org.whatsapp || org.hotline || org.phone || "").replace(/[^\d]/g, "");

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex flex-col bg-background text-foreground">
      {/* Contact strip (Deep Navy) */}
      <div className="hidden md:block bg-slate-950 text-slate-300 text-xs">
        <div className="mx-auto max-w-7xl px-4 h-9 flex items-center gap-4">
          {org.phone && <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {fmtPhone(org.phone)}</span>}
          {org.email && <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> {org.email}</span>}
          <div className="ml-auto flex items-center gap-3">
            {socials.map(([url, Icon], i) => (
              <a key={i} href={url} target="_blank" rel="noreferrer" className="opacity-90 hover:opacity-100 hover:text-white">
                <Icon className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Sticky top navbar (Deep Navy) */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center gap-3">
          <Link to="/site" className="flex items-center gap-2 min-w-0">
            {org.logoUrl ? (
              <img src={org.logoUrl} alt={brandTitle} className="h-9 w-9 rounded-full object-cover overflow-hidden shrink-0" />
            ) : (
              <div className="h-9 w-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0 overflow-hidden">
                {brandInitials}
              </div>
            )}
            <div className="font-bold truncate text-white">{brandTitle}</div>
          </Link>

          {/* Center links */}
          <nav className="hidden lg:flex items-center gap-1 mx-auto">
            <NavLink to="/site" end className={navCls}>{t("nav.home")}</NavLink>
            <div className="relative group">
              <button className={cn(navCls({ isActive: false }), "flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white border border-white/20")}>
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
            <LanguageToggle className="!border-white/20 !bg-white/10 !text-white hover:!bg-white/20 hover:!text-white" />
            <ThemeToggle className="!border-white/25 !bg-white/10 !text-white hover:!bg-white/20" />
            <Link to={loginRoute} className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 text-white px-3 h-9 text-sm font-semibold whitespace-nowrap hover:bg-emerald-700">
              <LogIn className="h-4 w-4 shrink-0" /> <span className="whitespace-nowrap">{t("nav.login")}</span>
            </Link>
            <button className="lg:hidden text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-md h-9 w-9 inline-flex items-center justify-center" onClick={() => setOpen(true)} aria-label="Open menu">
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
              <Link to={loginRoute} className="rounded-md bg-emerald-600 text-white px-3 py-2 text-sm font-semibold text-center whitespace-nowrap">{t("nav.login")}</Link>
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

      {/* Footer (Deep Navy) */}
      <footer className="bg-slate-950 text-slate-300 mt-16">
        <div className="mx-auto max-w-7xl px-4 py-12 grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              {org.logoUrl ? (
                <img src={org.logoUrl} alt={brandTitle} className="h-9 w-9 rounded-full object-cover overflow-hidden shrink-0" />
              ) : (
                <div className="h-9 w-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0 overflow-hidden">
                  {brandInitials}
                </div>
              )}
              <span className="font-bold text-white">{brandTitle}</span>
            </div>
            {footerAbout && <p className="text-sm leading-relaxed">{footerAbout}</p>}
            {org.registrationNo && <p className="text-xs mt-3 text-slate-400">Reg. No: {org.registrationNo}</p>}
            {showSocial && socials.length > 0 && (
              <div className="mt-4 flex items-center gap-3">
                {socials.map(([url, Icon], i) => (
                  <a key={i} href={url} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-white"><Icon className="h-4 w-4" /></a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="font-semibold text-white mb-3">{t("footer.programmes")}</h4>
            <ul className="space-y-2 text-sm">
              {programmeLinks.map((l) => (
                <li key={l.key}>
                  {l.external
                    ? <a href={l.href} className="hover:text-white">{l.label}</a>
                    : <Link to={l.href} className="hover:text-white">{l.label}</Link>}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-3">{t("footer.quickLinks")}</h4>
            <ul className="space-y-2 text-sm">
              {quickLinks.map((l, i) => (
                <li key={`${l.link}-${i}`}>
                  {isExternal(l.link)
                    ? <a href={l.link} target="_blank" rel="noreferrer" className="hover:text-white">{l.label}</a>
                    : <Link to={resolveLink(l.link)} className="hover:text-white">{l.label}</Link>}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-3">{t("footer.contact")}</h4>
            <ul className="space-y-2 text-sm">
              {org.address && <li className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-0.5 shrink-0" /> <span>{org.address}</span></li>}
              {org.phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> <span>{fmtPhone(org.phone)}</span></li>}
              {org.hotline && <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> <span>{fmtPhone(org.hotline)} (Hotline)</span></li>}
              {org.email && <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> <span>{org.email}</span></li>}
              {org.website && <li className="flex items-center gap-2"><Globe className="h-4 w-4" /> <span>{org.website}</span></li>}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto max-w-7xl px-4 py-4 text-xs flex flex-col sm:flex-row items-center gap-2 justify-between">
            <span>{copyright}</span>
            <span className="flex items-center gap-3">
              <Link to="/site/transparency" className="hover:text-white">{t("nav.transparency")}</Link>
              <Link to="/site/contact" className="hover:text-white">{t("nav.contact")}</Link>
              <Link to="/site/verify" className="hover:text-white">{t("footer.verify")}</Link>
            </span>
          </div>
        </div>
      </footer>

      {/* Floating green WhatsApp button — CMS-controlled number, site-wide. */}
      {waNumber && (
        <motion.a
          href={`https://wa.me/${waNumber}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-600/40 hover:bg-emerald-600"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.4 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
        >
          <span className="absolute inset-0 rounded-full bg-emerald-500 opacity-30 animate-ping" />
          <MessageCircle className="relative h-7 w-7" />
        </motion.a>
      )}
    </div>
  );
}

const navCls = ({ isActive }) =>
  cn(
    "px-3 py-2 text-sm font-medium rounded-md transition-colors",
    isActive ? "text-emerald-400" : "text-slate-300 hover:text-white hover:bg-white/10",
  );
const mobileCls = ({ isActive }) =>
  cn("rounded-md px-3 py-2 text-sm font-medium", isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent");
