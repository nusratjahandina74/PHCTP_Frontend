import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import {
  BookOpen, Award, Clock, Users, Quote, ShieldCheck, Search, ClipboardList, Printer, Megaphone,
  Newspaper, CalendarDays, ArrowRight, Target, Eye, Cpu, Wrench, Briefcase, GraduationCap, Heart,
  Layers, MonitorSmartphone, Zap, Sparkles, Stethoscope, Building,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Input } from "../../../components/ui/input";
import { Modal, StatusBadge, useToast } from "../../components/common.jsx";
import { AdmitSlipPrint } from "../../components/PrintCards.jsx";
import {
  CmsSection, HeroSlider, Reveal, HoverLift, HomeSkeleton, AboutSlider, GalleryGrid,
  FaqAccordion, CtaBanner, cmsLink,
} from "./HomePage.jsx";
import pub from "../../api/publicApi.js";
import { isColdError, useColdRetry } from "../../api/warmup.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { useLang } from "../../context/LanguageContext.jsx";

// ---------------------------------------------------------------------------
// PHCTP landing page — /site/training.
// "PHCTP — Primary Health Care And Vocational Training Project".
// Visual identity: a modern TECHNICAL / ACADEMIC SKILL-LAB — blueprint grid
// backgrounds, squared structured cards, mono "lab tags", emerald + amber.
//
// Data: the hero + CMS blocks come from the CMS page "training"; Services, News
// & Events, Notice Board, Success Stories, About (+ 10-image slider), Gallery,
// FAQ and the Chairman message are wired exactly like the GBSKS home page
// (GET /api/public/home + /news?panel=public), so every active CMS record shows.
//
// Layout (top → bottom):
//   Hero → Chairman message (full width) → stats → quick tools → About
//   → Services → CMS blocks (courses, batch schedules…) → Notice Board
//   → News & Events → Success Stories → Gallery → FAQ → Call to action
// ---------------------------------------------------------------------------

const DEFAULT_HERO = {
  heading: "PHCTP — Primary Health Care And Vocational Training Project",
  subheading:
    "Hands-on vocational training in computer, electrical, tailoring, parlour, block & batik and more — with recognised certification and employment linkage.",
};

// Shown only while the CMS has no batch-schedule items yet. Edit freely.
const DEFAULT_SHIFT_BADGES = [
  { icon: Clock, label: "9:00 AM–11:00 AM", hint: "Morning shift" },
  { icon: Clock, label: "11:00 AM–1:00 PM", hint: "Late-morning shift" },
  { icon: MonitorSmartphone, label: "12-Desk Labs", hint: "Hands-on practice" },
];

const SERVICE_ICON = {
  training: Briefcase, course: BookOpen, school: GraduationCap, heart: Heart, medical: Heart,
  computer: MonitorSmartphone, tools: Wrench, electrical: Zap, skill: Cpu, certificate: Award, users: Users,
};
const serviceIcon = (s) => SERVICE_ICON[String(s?.icon || "").trim().toLowerCase()] || Layers;

const isExternalHref = (href) => /^(https?:)?\/\//i.test(String(href || "").trim());

// Blueprint-grid texture used behind alternating sections.
const GRID_BG =
  "bg-slate-50 dark:bg-slate-900/40 [background-image:linear-gradient(to_right,rgba(16,185,129,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.07)_1px,transparent_1px)] [background-size:32px_32px]";


// --- CMS Impact Counters ----------------------------------------------------
// Cards come from homeData.impactCounters (Super Admin -> Website CMS -> Impact
// Counters). Each card: label, icon, value, prefix and suffix; only active cards
// show and they follow the dashboard's order. The count-up below is the exact
// AnimatedCounter used on the GBSKS home page.
const IMPACT_ICON = {
  school: GraduationCap, training: Briefcase, medical: Stethoscope, heart: Heart,
  staff: Users, users: Users, award: Award, building: Building, donor: Heart, patients: Stethoscope,
  // friendly aliases so any reasonable icon key typed in the CMS still resolves
  graduation: GraduationCap, students: GraduationCap, trainees: Briefcase, course: BookOpen,
  doctor: Stethoscope, hospital: Stethoscope, branch: Building, branches: Building,
};
const impactIcon = (key) => IMPACT_ICON[String(key || "").trim().toLowerCase()] || Building;

const IMPACT_TINTS = [
  "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
  "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  "bg-rose-500/10 text-rose-600 dark:text-rose-400",
];

// Splits a counter value into prefix / number / suffix so that numbers typed any
// way in the CMS animate correctly:
//   3100       -> { prefix: "",  target: 3100,  suffix: "" }
//   "3,100+"   -> { prefix: "",  target: 3100,  suffix: "+" }
//   "৳ 1.5M"   -> { prefix: "৳ ", target: 1.5,   suffix: "M", decimals: 1 }
//   "N/A"      -> { text: "N/A" }   (no digits -> shown as-is, not animated)
const COUNTER_RE = /^([^\d\-.,]*?)(-?\d[\d,]*(?:\.\d+)?|-?\.\d+)\s*(.*)$/;
function parseCounterValue(raw) {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return { prefix: "", target: 0, decimals: 0, suffix: "" };
    const dec = String(raw).includes(".") ? String(raw).split(".")[1].length : 0;
    return { prefix: "", target: raw, decimals: Math.min(dec, 2), suffix: "" };
  }
  const str = String(raw ?? "").trim();
  if (!str) return { prefix: "", target: 0, decimals: 0, suffix: "" };
  const m = str.match(COUNTER_RE);
  if (!m) return { text: str };
  const numStr = m[2].replace(/,/g, "");
  const target = parseFloat(numStr);
  if (!Number.isFinite(target)) return { text: str };
  const dec = numStr.includes(".") ? numStr.split(".")[1].length : 0;
  return { prefix: m[1], target, decimals: Math.min(dec, 2), suffix: m[3] };
}

// Animated count-up (Framer Motion `useInView`): the number rolls from 0 up to
// its target — with thousands separators and any prefix / suffix kept — the
// first time the card scrolls into view. If the CMS value later changes it
// glides from what is on screen to the new number. Respects reduced-motion.
function AnimatedCounter({ value = 0, prefix = "", suffix = "", duration = 1800, className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const parsed = useMemo(() => parseCounterValue(value), [value]);
  const target = parsed.target ?? 0;
  const decimals = parsed.decimals ?? 0;
  const [display, setDisplay] = useState(0);
  const shown = useRef(0);

  useEffect(() => {
    if (!inView || parsed.text !== undefined) return undefined;
    const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced || duration <= 0 || shown.current === target) {
      shown.current = target;
      setDisplay(target);
      return undefined;
    }
    const from = shown.current;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4); // easeOutQuart: fast start, soft landing
      const v = p >= 1 ? target : from + (target - from) * eased;
      shown.current = v;
      setDisplay(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, duration, parsed.text]);

  if (parsed.text !== undefined) return <span ref={ref} className={className}>{parsed.text}</span>;

  const fmt = (n) => (decimals ? n : Math.round(n)).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const pre = parsed.prefix || prefix;
  const suf = parsed.suffix || suffix;
  return (
    <span ref={ref} className={className} aria-label={`${pre}${fmt(target)}${suf}`}>
      {pre}{fmt(display)}{suf}
    </span>
  );
}

// --- Section header: mono lab-tag + left-aligned title + full-width intro ----
function LabHeader({ tag, title, desc, action }) {
  return (
    <div className="mb-8 w-full">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {tag && (
            <div className="mb-2 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest brand-subheading">
              <span className="h-2.5 w-2.5 bg-amber-500" /> {tag}
            </div>
          )}
          <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl brand-heading">{title}</h2>
          <div className="mt-2 h-1 w-16 bg-emerald-600" />
        </div>
        {action}
      </div>
      {desc && <p className="mt-4 w-full max-w-none leading-relaxed text-muted-foreground whitespace-pre-line">{desc}</p>}
    </div>
  );
}

function LabSection({ id, grid, children }) {
  return (
    <section id={id} className={`scroll-mt-20 border-b ${grid ? GRID_BG : ""}`}>
      <div className="mx-auto w-full max-w-7xl px-4 py-14">{children}</div>
    </section>
  );
}

export default function TrainingLandingPage() {
  const { money, org: orgCfg, date } = useOrgConfig();
  const { t } = useLang();
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [round, setFailedRound] = useColdRetry();
  const [certNo, setCertNo] = useState("");
  const [trackValue, setTrackValue] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackMsg, setTrackMsg] = useState("");
  const [trackResult, setTrackResult] = useState(null);
  const [slipOpen, setSlipOpen] = useState(false);
  const [levelFilter, setLevelFilter] = useState("all");
  const [shiftPick, setShiftPick] = useState(null);

  useEffect(() => {
    let alive = true;
    let cold = false;
    const soft = (fallback) => (error) => {
      if (isColdError(error)) cold = true;
      return fallback;
    };
    Promise.all([
      pub.get("/pages/training").catch(soft(({ data: {} }))),
      pub.get("/courses").catch(soft(({ data: { items: [] } }))),
      pub.get("/stories").catch(soft(({ data: { items: [] } }))),
      pub.get("/projects").catch(soft(({ data: { items: [] } }))),
      // Same sources the GBSKS home page uses for Services / News / About /
      // Gallery / FAQ / Chairman message.
      pub.get("/home").catch(soft(({ data: null }))),
      pub.get("/news", { params: { panel: "public" } }).catch(soft(({ data: { items: [] } }))),
      pub.get("/services", { params: { project: "training" } }).catch(soft(({ data: { items: [] } }))),
    ])
      .then(([page, courses, stories, projects, home, news, services]) => {
        if (!alive) return;
        const next = {
          page: page.data?.page || null,
          courses: courses.data?.items || [],
          stories: stories.data?.items || [],
          project: (projects.data?.items || []).find((p) => p.key === "training") || null,
          home: home.data || {},
          allNews: news.data?.items || [],
          projectServices: services.data?.items || [],
        };
        // A failed retry never overwrites content that already loaded.
        setData((prev) => (cold && prev ? prev : next));
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
        if (cold) setFailedRound(round);
      });
    return () => { alive = false; };
  }, [round, setFailedRound]);

  const sections = useMemo(
    () => [...(data?.page?.sections || [])].filter((s) => s.isActive !== false).sort((a, b) => (a.order || 0) - (b.order || 0)),
    [data],
  );

  // Skeleton until the first load settles (includes the backend wake-up).
  if (loading) return <HomeSkeleton />;

  const home = data?.home || {};
  const org = home.organization || orgCfg || {};
  const hero = data?.page?.hero || {};
  const courses = data?.courses || [];
  const homeSections = [...(home.page?.sections || [])].filter((s) => s.isActive !== false).sort((a, b) => (a.order || 0) - (b.order || 0));

  // ---- Hero slides ---------------------------------------------------------
  const cmsSlides = (hero.slides || []).filter((s) => s && (s.image || s.heading || s.subheading)).slice(0, 5);
  const slides = cmsSlides.length
    ? cmsSlides
    : [{
        image: hero.image,
        heading: hero.heading || data?.page?.title || DEFAULT_HERO.heading,
        subheading: hero.subheading || data?.project?.description || DEFAULT_HERO.subheading,
        ctaLabel: hero.ctaLabel || "Apply Online",
        ctaLink: hero.ctaLink || "/site/admission",
      }];

  // ---- Chairman message (about.leadership → CMS leadership block) ----------
  const aboutSingleton = home.about || {};
  const leadershipItem = [...sections, ...homeSections].find((s) => s.type === "leadership")?.items?.[0];
  const chairman = aboutSingleton.leadershipMessage || aboutSingleton.leadershipName
    ? { message: aboutSingleton.leadershipMessage, name: aboutSingleton.leadershipName, title: aboutSingleton.leadershipTitle, photo: aboutSingleton.leadershipPhoto }
    : leadershipItem
      ? { message: leadershipItem.text, name: leadershipItem.title, title: leadershipItem.label, photo: leadershipItem.image }
      : null;

  // ---- About (story, mission/vision, up-to-10-image slider) ----------------
  const aboutSec = sections.find((s) => s.type === "about") || null;
  const secItems = aboutSec?.items || [];
  const findItem = (re) => secItems.find((it) => re.test(String(it.label || it.icon || it.title || "").toLowerCase()));
  const missionItem = findItem(/mission/);
  const visionItem = findItem(/vision/);
  const aboutImages = (aboutSingleton.images || []).filter((i) => i && i.image);
  const about = {
    heading: aboutSec?.title || aboutSingleton.heading || "About PHCTP",
    subheading: aboutSec?.subtitle || aboutSingleton.subheading || "Who we are",
    story: aboutSec?.body || aboutSingleton.story || org.about,
    missionTitle: missionItem?.title || aboutSingleton.missionTitle || "Our Mission",
    missionText: missionItem?.text || aboutSingleton.missionText,
    visionTitle: visionItem?.title || aboutSingleton.visionTitle || "Our Vision",
    visionText: visionItem?.text || aboutSingleton.visionText,
    images: aboutImages.length ? aboutImages : (aboutSec?.image ? [{ image: aboutSec.image }] : []),
  };
  const hasAbout = Boolean(about.story || about.missionText || about.visionText || about.images.length);

  // ---- Services (live /home + /services?project=training, CMS block fallback)
  const svcOk = (s) => s && s.isActive !== false && s.title && (!s.projectKey || s.projectKey === "training" || s.projectKey === "general");
  const seenSvc = new Set();
  let services = [...(data?.projectServices || []), ...(home.services || [])].filter((s) => {
    const key = s?._id || s?.title;
    if (!svcOk(s) || seenSvc.has(key)) return false;
    seenSvc.add(key);
    return true;
  });
  const servicesSec = sections.find((s) => s.type === "services");
  if (!services.length && servicesSec?.items?.length) {
    services = servicesSec.items.map((it) => ({ title: it.title, description: it.text, link: it.link, icon: it.icon, label: it.label }));
  }

  // ---- News & Events / Notice Board (identical rules to GBSKS) -------------
  const newsItems = (data?.allNews || []).length ? data.allNews : (home.news || []);
  const notices = newsItems
    .filter((n) => n && n.isActive !== false && String(n.category || "").toLowerCase() === "notice")
    .slice(0, 6);
  const seenNews = new Set();
  const latestNews = [...(Array.isArray(home.news) ? home.news : []), ...(data?.allNews || [])]
    .filter((n) => {
      const key = n?._id || n?.slug;
      if (!n || !n.title || n.isActive === false || seenNews.has(key)) return false;
      seenNews.add(key);
      if (String(n.category || "").toLowerCase() === "notice") return false;
      const panels = Array.isArray(n.targetPanels) ? n.targetPanels : [];
      return panels.length === 0 || panels.includes("public");
    })
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))
    .slice(0, 6);

  // ---- Success stories (project stories first, else the home feed) ---------
  const storyPool = (data?.stories || []).length ? data.stories : (home.stories || []);
  const stories = storyPool
    .filter((s) => s && s.isActive !== false && (s.story || s.title) && (!s.projectKey || s.projectKey === "training" || s.projectKey === "general"))
    .slice(0, 6);

  // ---- Gallery -------------------------------------------------------------
  const gallery = Array.isArray(home.gallery) ? home.gallery : [];

  // ---- FAQ (this page's CMS block, else the home page's) -------------------
  const faqSec = sections.find((s) => s.type === "faq") || homeSections.find((s) => s.type === "faq") || null;

  // ---- Remaining CMS blocks (order preserved) ------------------------------
  const HANDLED = ["stats", "services", "about", "gallery", "leadership", "faq", "cta"];
  const contentSections = sections.filter((s) => !HANDLED.includes(s.type));
  const ctaSections = sections.filter((s) => s.type === "cta");

  // ---- Interactive shift badges (CMS batch schedule items, else defaults) ---
  const scheduleSec = sections.find((s) => s.type === "text" && /batch|schedule|shift|time/i.test(`${s.title || ""} ${s.subtitle || ""}`));
  const shiftBadges = scheduleSec?.items?.length
    ? scheduleSec.items.map((it) => ({ icon: Clock, label: it.label || it.title, hint: it.label ? it.title : it.text }))
    : DEFAULT_SHIFT_BADGES;

  // ---- Course level filter -------------------------------------------------
  const levels = [...new Set(courses.map((c) => String(c.level || "").trim()).filter(Boolean))];

  const submitCert = (e) => {
    e.preventDefault();
    const v = certNo.trim();
    navigate(v ? `/verify/certificate/${encodeURIComponent(v)}` : "/verify");
  };

  // Look up an admission application by Form No. or the phone number used to
  // apply. The same value is sent as both params — the backend matches either.
  const submitTrack = async (e) => {
    e.preventDefault();
    const value = trackValue.trim();
    if (!value) { toast.error("Enter your Form No. or phone number."); return; }
    setTracking(true);
    setTrackMsg("");
    setTrackResult(null);
    try {
      const { data: res } = await pub.get("/applications/track", { params: { formNo: value, phone: value } });
      if (res?.item) setTrackResult(res.item);
      else setTrackMsg("No application found for these details.");
    } catch (err) {
      if (err?.response?.status === 404) setTrackMsg("No application found for these details.");
      else toast.error(err?.response?.data?.message || "Could not track the application. Please try again.");
    } finally {
      setTracking(false);
    }
  };

  const trackStatus = (status) => {
    const s = String(status || "").toLowerCase();
    return s === "approved" ? "approved" : s === "rejected" ? "rejected" : "pending";
  };

  // ---- Impact counters (CMS -> Impact Counters tab) ------------------------
  // Active cards only, in dashboard order. Until at least one active card
  // exists, live platform numbers are shown so the strip is never empty.
  const cmsCounters = (Array.isArray(home.impactCounters) ? home.impactCounters : [])
    .filter((c) => c && c.isActive !== false && c.label)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
  const liveStats = home.stats || {};
  const avgMonths = avgDurationMonths(courses);
  const impactCards = cmsCounters.length
    ? cmsCounters
    : [
        { label: "Courses offered", icon: "course", value: courses.length },
        { label: "Training Course Graduates", icon: "training", value: liveStats.trainees || 0 },
        { label: "Total Branches", icon: "building", value: liveStats.branches || 0 },
        ...(avgMonths ? [{ label: "Avg. course duration", icon: "award", value: avgMonths, suffix: " mo" }] : []),
      ];

  const visibleCourses = levelFilter === "all" ? courses : courses.filter((c) => String(c.level || "").trim() === levelFilter);

  return (
    <div className="w-full">
      {/* Hero — animated CMS-driven slider (auto-rotating, cross-fade). */}
      <HeroSlider slides={slides} org={org} page={data?.page} t={t} />

      {/* Chairman's message — full width, straight under the hero. */}
      {chairman && (chairman.message || chairman.name) && (
        <section className="w-full border-b bg-white dark:bg-background">
          <div className="mx-auto w-full max-w-7xl px-4 py-10">
            <Reveal className="w-full">
              <div className="grid w-full overflow-hidden rounded-xl border-2 border-emerald-600/20 bg-card shadow-sm md:grid-cols-[280px_1fr]">
                <div className="relative flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-emerald-700 to-emerald-600 p-6 text-white">
                  <div className="absolute left-0 top-0 h-full w-1.5 bg-amber-400" />
                  {chairman.photo ? (
                    <img src={chairman.photo} alt={chairman.name || "Chairman"} className="h-40 w-40 rounded-lg border-4 border-white/80 object-cover shadow-lg" />
                  ) : (
                    <div className="flex h-40 w-40 items-center justify-center rounded-lg border-4 border-white/60 bg-white/10"><Users className="h-14 w-14" /></div>
                  )}
                  <div className="text-center leading-tight">
                    {chairman.name && <div className="text-lg font-bold">{chairman.name}</div>}
                    {chairman.title && <div className="mt-1 text-sm font-medium text-amber-200">{chairman.title}</div>}
                  </div>
                </div>
                <div className="w-full p-6 md:p-8">
                  <div className="mb-3 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest brand-subheading">
                    <span className="h-2.5 w-2.5 bg-amber-500" /> Message from the Chairman
                  </div>
                  <Quote className="mb-2 h-8 w-8 text-emerald-600/40" />
                  {chairman.message && <p className="w-full whitespace-pre-line text-base italic leading-relaxed text-muted-foreground md:text-lg">{chairman.message}</p>}
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* Stat strip — lab "console" tiles */}
      <section className="border-b bg-muted/40">
        <div className="mx-auto w-full max-w-7xl px-4 py-10">
          <Reveal>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {impactCards.map((c, i) => {
                const Icon = impactIcon(c.icon);
                return (
                  <motion.div key={c._id || c.label || i} whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 300, damping: 22 }} className="h-full">
                    <Card className="h-full rounded-lg border-t-4 border-t-emerald-600 p-5">
                      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-md ${IMPACT_TINTS[i % IMPACT_TINTS.length]}`}><Icon className="h-5 w-5" /></div>
                      <div className="text-3xl font-extrabold tabular-nums md:text-4xl">
                        <AnimatedCounter value={c.value} prefix={c.prefix || ""} suffix={c.suffix || ""} />
                      </div>
                      <div className="mt-1 font-mono text-xs uppercase tracking-wide text-muted-foreground">{c.label}</div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Quick tools — certificate verification + admission tracking */}
      <Reveal>
        <section className="border-b bg-emerald-50 dark:bg-emerald-950/30">
          <div className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-8 lg:grid-cols-2">
            <form onSubmit={submitCert} className="flex w-full flex-col gap-3 rounded-lg border border-emerald-200 bg-card p-5 dark:border-emerald-900">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-white"><ShieldCheck className="h-5 w-5" /></div>
                <div>
                  <div className="text-sm font-semibold">Verify a certificate</div>
                  <div className="text-xs text-muted-foreground">Enter the certificate or token number to confirm it is genuine.</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Input value={certNo} onChange={(e) => setCertNo(e.target.value)} placeholder="Certificate / token number" className="flex-1" />
                <Button type="submit" className="shrink-0 bg-emerald-600 text-white hover:bg-emerald-700">Verify</Button>
              </div>
            </form>

            <form onSubmit={submitTrack} className="flex w-full flex-col gap-3 rounded-lg border border-amber-200 bg-card p-5 dark:border-amber-900/60">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-amber-500 text-slate-900"><ClipboardList className="h-5 w-5" /></div>
                <div>
                  <div className="text-sm font-semibold">Track Admission Status</div>
                  <div className="text-xs text-muted-foreground">Enter your Form No. or the phone number you applied with.</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Input value={trackValue} onChange={(e) => setTrackValue(e.target.value)} placeholder="Form No. or phone number" className="flex-1" />
                <Button type="submit" disabled={tracking} className="shrink-0 bg-amber-500 text-slate-900 hover:bg-amber-400">
                  <Search className="h-4 w-4" /> {tracking ? "Tracking…" : "Track"}
                </Button>
              </div>
            </form>
          </div>

          {(trackMsg || trackResult) && (
            <div className="mx-auto w-full max-w-7xl px-4 pb-8">
              {trackMsg && <p className="text-sm text-muted-foreground">{trackMsg}</p>}
              {trackResult && (
                <Card className="w-full rounded-lg p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold">{trackResult.name || "—"}</div>
                      <div className="text-sm text-muted-foreground">{trackResult.courseTitle || "—"}</div>
                    </div>
                    <StatusBadge status={trackStatus(trackResult.status)} />
                  </div>
                  <div className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
                    <div><span className="text-muted-foreground">Form No: </span>{trackResult.formNo || "—"}</div>
                    <div><span className="text-muted-foreground">Batch No: </span>{trackResult.batchNo || "—"}</div>
                    <div><span className="text-muted-foreground">Submitted: </span>{trackResult.createdAt ? new Date(trackResult.createdAt).toLocaleDateString("en-GB") : "—"}</div>
                  </div>
                  {trackResult.handledNote && <p className="mt-3 rounded-md bg-muted px-3 py-2 text-sm">{trackResult.handledNote}</p>}
                  <div className="mt-4">
                    <Button variant="outline" onClick={() => setSlipOpen(true)}><Printer className="h-4 w-4" /> Print Admit Slip</Button>
                  </div>
                </Card>
              )}
            </div>
          )}
        </section>
      </Reveal>

      <Modal
        open={slipOpen}
        onClose={() => setSlipOpen(false)}
        title="Admit slip preview"
        description="Use the Print button to print the A4 admit slip."
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setSlipOpen(false)}>Close</Button>
            <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
          </>
        }
      >
        <div className="overflow-visible">
          <AdmitSlipPrint application={trackResult} org={org} />
        </div>
      </Modal>

      {/* About — full-width text, Mission & Vision side by side, then slider */}
      {hasAbout && (
        <LabSection id="about" grid>
          <Reveal className="w-full">
            <LabHeader tag={about.subheading} title={about.heading} desc={about.story} />
            {(about.missionText || about.visionText) && (
              <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2">
                {about.missionText && (
                  <Card className="w-full rounded-lg border-l-4 border-l-emerald-600 p-6">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-md bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"><Target className="h-6 w-6" /></div>
                    <h3 className="text-lg font-bold">{about.missionTitle}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{about.missionText}</p>
                  </Card>
                )}
                {about.visionText && (
                  <Card className="w-full rounded-lg border-l-4 border-l-amber-500 p-6">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400"><Eye className="h-6 w-6" /></div>
                    <h3 className="text-lg font-bold">{about.visionTitle}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{about.visionText}</p>
                  </Card>
                )}
              </div>
            )}
            {about.images.length > 0 && (
              <div className="mt-8 w-full"><AboutSlider images={about.images.slice(0, 10)} /></div>
            )}
          </Reveal>
        </LabSection>
      )}

      {/* Our Training Services — split cards (icon panel | content) */}
      {services.length > 0 && (
        <LabSection id="services">
          <LabHeader
            tag="What we offer"
            title="Our Training Services"
            desc={servicesSec?.body}
          />
          <div className="grid w-full gap-5 md:grid-cols-2">
            {services.map((s, i) => {
              const Icon = serviceIcon(s);
              const href = s.link ? cmsLink(s.link) : "";
              return (
                <Reveal key={s._id || s.title || i} delay={(i % 2) * 0.07} className="h-full">
                  <HoverLift className="h-full">
                    <Card className="grid h-full overflow-hidden rounded-lg sm:grid-cols-[120px_1fr]">
                      <div className={`flex items-center justify-center p-6 ${i % 2 ? "bg-amber-500 text-slate-900" : "bg-emerald-600 text-white"}`}>
                        <Icon className="h-10 w-10" />
                      </div>
                      <div className="flex flex-col p-5">
                        {(s.label || s.projectKey) && (
                          <span className="mb-2 w-fit bg-emerald-600/10 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                            {s.label || "Training"}
                          </span>
                        )}
                        <h3 className="text-lg font-bold">{s.title}</h3>
                        {s.description && <p className="mt-1 flex-1 text-sm text-muted-foreground line-clamp-4">{s.description}</p>}
                        {href && (
                          <Button asChild variant="outline" size="sm" className="mt-4 self-start">
                            {isExternalHref(href)
                              ? <a href={href}>Learn more <ArrowRight className="h-4 w-4" /></a>
                              : <Link to={href}>Learn more <ArrowRight className="h-4 w-4" /></Link>}
                          </Button>
                        )}
                      </div>
                    </Card>
                  </HoverLift>
                </Reveal>
              );
            })}
          </div>
        </LabSection>
      )}

      {/* Shift & lab highlights — interactive badges */}
      <section className="border-b bg-emerald-700 text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-3 px-4 py-5">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-amber-300">
            <Sparkles className="h-4 w-4" /> Skill-lab at a glance
          </span>
          {shiftBadges.map((b) => {
            const active = shiftPick === b.label;
            return (
              <button
                key={b.label}
                type="button"
                onClick={() => setShiftPick(active ? null : b.label)}
                title={b.hint}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold transition ${active ? "border-amber-300 bg-amber-400 text-slate-900" : "border-white/30 bg-white/10 hover:bg-white/20"}`}
              >
                <b.icon className="h-4 w-4" /> {b.label}
              </button>
            );
          })}
          {shiftPick && <span className="text-sm text-emerald-100">{shiftBadges.find((b) => b.label === shiftPick)?.hint}</span>}
        </div>
      </section>

      {/* CMS blocks in order: courses, batch schedules, text blocks … */}
      {contentSections.map((s) => {
        if (s.type === "courses") {
          return (
            <LabSection key={s.key || s.title} id="courses" grid>
              <LabHeader
                tag="Skill tracks"
                title={s.title || "Our Courses"}
                desc={s.body || s.subtitle}
                action={<Button asChild variant="outline"><Link to="/site/courses">View all courses <ArrowRight className="h-4 w-4" /></Link></Button>}
              />
              {levels.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-2">
                  {["all", ...levels].map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setLevelFilter(lv)}
                      className={`rounded-md border px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wide transition ${levelFilter === lv ? "border-emerald-600 bg-emerald-600 text-white" : "bg-background text-muted-foreground hover:border-emerald-600 hover:text-foreground"}`}
                    >
                      {lv === "all" ? "All levels" : lv}
                    </button>
                  ))}
                </div>
              )}
              {visibleCourses.length === 0 ? (
                <p className="text-muted-foreground">Courses will appear here once the training admin publishes them.</p>
              ) : (
                <div className="grid w-full gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleCourses.slice(0, 9).map((c) => {
                    const fee = c.feeOptions?.total ?? c.feeOptions?.admission ?? null;
                    return (
                      <Reveal key={c._id} className="h-full">
                        <HoverLift className="h-full">
                          <Card className="flex h-full flex-col overflow-hidden rounded-lg">
                            <div className="flex items-center justify-between bg-slate-900 px-5 py-2.5 text-white">
                              <span className="font-mono text-xs font-semibold tracking-widest text-amber-300">{c.code || "COURSE"}</span>
                              {c.durationMonths ? <span className="inline-flex items-center gap-1 text-xs"><Clock className="h-3.5 w-3.5" /> {c.durationMonths} months</span> : null}
                            </div>
                            <div className="flex flex-1 flex-col p-5">
                              <h3 className="text-lg font-bold">{c.title}</h3>
                              {c.description && <p className="mt-2 flex-1 text-sm text-muted-foreground line-clamp-3">{c.description}</p>}
                              <div className="mt-4 flex flex-wrap items-center gap-2">
                                {c.level ? <Badge variant="outline" className="rounded-md font-mono text-[11px] uppercase">{c.level}</Badge> : null}
                                <Badge className="rounded-md border-0 bg-emerald-600/10 font-mono text-[11px] uppercase text-emerald-700 dark:text-emerald-400">12-Desk Lab</Badge>
                                {fee ? <span className="ml-auto text-sm font-bold text-emerald-700 dark:text-emerald-400">{money ? money(fee) : `৳ ${Number(fee).toLocaleString("en-US")}`}</span> : null}
                              </div>
                              <Button asChild size="sm" className="mt-4 w-full bg-emerald-600 text-white hover:bg-emerald-700">
                                <Link to={`/site/apply?type=training-enrollment&project=training&courseId=${c._id}`}>Apply for this course <ArrowRight className="h-4 w-4" /></Link>
                              </Button>
                            </div>
                          </Card>
                        </HoverLift>
                      </Reveal>
                    );
                  })}
                </div>
              )}
            </LabSection>
          );
        }
        if (s.type === "text") {
          const items = (s.items || []).filter((it) => it && (it.title || it.text || it.label));
          return (
            <LabSection key={s.key || s.title}>
              <LabHeader tag={s.subtitle} title={s.title} desc={s.body} />
              {items.length > 0 && (
                <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {items.map((it, i) => (
                    <HoverLift key={i} className="h-full">
                      <Card className="h-full rounded-lg border-t-4 border-t-amber-500 p-5">
                        {it.label && <span className="mb-2 inline-block bg-amber-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-700 dark:text-amber-400">{it.label}</span>}
                        {it.title && <h3 className="font-bold">{it.title}</h3>}
                        {it.text && <p className="mt-1 text-sm text-muted-foreground">{it.text}</p>}
                      </Card>
                    </HoverLift>
                  ))}
                </div>
              )}
            </LabSection>
          );
        }
        return (
          <Reveal key={s.key || s.title}>
            <CmsSection section={s} courses={courses} org={org} money={money} date={date} />
          </Reveal>
        );
      })}

      {/* Fallback course catalogue when the CMS has no "courses" block yet. */}
      {!sections.some((s) => s.type === "courses") && courses.length > 0 && (
        <Reveal>
          <CmsSection
            section={{ key: "courses-fallback", type: "courses", title: "Our Courses", subtitle: "Choose a trade, learn by doing" }}
            courses={courses}
            money={money}
          />
        </Reveal>
      )}

      {/* Notice Board */}
      <LabSection id="notices" grid>
        <LabHeader tag="Official updates" title="Notice Board" />
        {notices.length === 0 ? (
          <Card className="w-full rounded-lg p-6 text-sm text-muted-foreground">{t("home.noticesEmpty") || "No notices at the moment."}</Card>
        ) : (
          <Card className="w-full divide-y overflow-hidden rounded-lg">
            {notices.map((n) => {
              const d = n.publishedAt ? new Date(n.publishedAt) : null;
              return (
                <div key={n._id || n.slug} className="flex w-full items-center gap-4 p-4">
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md bg-emerald-600 text-white">
                    <span className="text-lg font-extrabold leading-none">{d ? d.getDate() : <Megaphone className="h-5 w-5" />}</span>
                    {d && <span className="font-mono text-[10px] uppercase">{d.toLocaleString("en", { month: "short" })}</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{n.title}</p>
                    <span className="text-xs text-muted-foreground">{date(n.publishedAt)}</span>
                  </div>
                  <Link to={`/site/news/${n.slug}`} className="shrink-0 text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400">View</Link>
                </div>
              );
            })}
          </Card>
        )}
      </LabSection>

      {/* News & Events */}
      {latestNews.length > 0 && (
        <LabSection id="news">
          <LabHeader
            tag="Stay updated"
            title="Latest News & Events"
            action={<Button asChild variant="outline"><Link to="/site/news">All news &amp; events <ArrowRight className="h-4 w-4" /></Link></Button>}
          />
          <div className="grid w-full gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latestNews.map((n, i) => (
              <Reveal key={n._id || n.slug || i} delay={(i % 3) * 0.07} className="h-full">
                <HoverLift className="h-full">
                  <Link to={`/site/news/${n.slug}`} className="block h-full">
                    <Card className="flex h-full flex-col overflow-hidden rounded-lg p-0">
                      <div className="group aspect-video overflow-hidden bg-muted">
                        {n.image ? (
                          <img src={n.image} alt={n.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-600/20 to-slate-900/20"><Newspaper className="h-10 w-10 text-emerald-700 dark:text-emerald-400" /></div>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge variant="secondary" className="rounded-md font-mono uppercase">{n.category || "news"}</Badge>
                          <CalendarDays className="h-3.5 w-3.5" /> <span>{date(n.publishedAt)}</span>
                        </div>
                        <h3 className="mt-2 font-bold line-clamp-2">{n.title}</h3>
                        {n.excerpt && <p className="mt-1 flex-1 text-sm text-muted-foreground line-clamp-3">{n.excerpt}</p>}
                        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">Read more <ArrowRight className="h-4 w-4" /></span>
                      </div>
                    </Card>
                  </Link>
                </HoverLift>
              </Reveal>
            ))}
          </div>
        </LabSection>
      )}

      {/* Success Stories */}
      {stories.length > 0 && (
        <LabSection id="stories" grid>
          <LabHeader tag="Real graduates, real jobs" title="Success Stories" />
          <div className="grid w-full gap-5 md:grid-cols-2 lg:grid-cols-3">
            {stories.map((s, i) => (
              <Reveal key={s._id || s.title || i} delay={(i % 3) * 0.07} className="h-full">
                <HoverLift className="h-full">
                  <Card className="flex h-full flex-col rounded-lg border-l-4 border-l-emerald-600 p-6">
                    <Quote className="mb-3 h-6 w-6 text-emerald-600/60" />
                    <p className="flex-1 whitespace-pre-line text-sm text-muted-foreground line-clamp-6">{s.story}</p>
                    <div className="mt-4 flex items-center gap-3">
                      {s.photo ? (
                        <img src={s.photo} alt={s.personName || s.title} loading="lazy" className="h-12 w-12 rounded-md border object-cover" />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-md bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"><Award className="h-5 w-5" /></div>
                      )}
                      <div className="min-w-0 leading-tight">
                        <div className="truncate text-sm font-semibold">{s.personName || s.title}</div>
                        {s.title && s.personName && <div className="truncate text-xs text-muted-foreground">{s.title}</div>}
                      </div>
                    </div>
                  </Card>
                </HoverLift>
              </Reveal>
            ))}
          </div>
        </LabSection>
      )}

      {/* Gallery — 4-column grid */}
      {gallery.length > 0 && (
        <LabSection id="gallery">
          <LabHeader
            tag="Inside the skill-lab"
            title="Gallery"
            action={gallery.length > 8 ? <Button asChild variant="outline"><Link to="/site/gallery">View all photos <ArrowRight className="h-4 w-4" /></Link></Button> : null}
          />
          <GalleryGrid items={gallery} limit={8} />
        </LabSection>
      )}

      {/* FAQ accordion */}
      {faqSec && (faqSec.items || []).length > 0 && (
        <LabSection id="faq" grid>
          <LabHeader tag={faqSec.subtitle || "Got questions?"} title={faqSec.title || "Frequently Asked Questions"} desc={faqSec.body} />
          <FaqAccordion items={faqSec.items} theme="training" />
        </LabSection>
      )}

      {/* Closing call-to-action — CMS-managed, with a safe default. */}
      {(ctaSections.length > 0 ? ctaSections : [DEFAULT_CTA]).map((s) => (
        <Reveal key={s.key || s.title}>
          <CtaBanner section={s} org={org} theme="training" fallbackLink="/site/apply?type=training-enrollment&project=training" eyebrow={s.subtitle || "Admissions open"} />
        </Reveal>
      ))}
    </div>
  );
}

const DEFAULT_CTA = {
  key: "cta-fallback",
  type: "cta",
  title: "Ready to Start Learning a Skill?",
  subtitle: "Applications are open",
  body: "Join the next batch and earn a recognised certificate — or verify a certificate you have already earned.",
  items: [
    { title: "Apply Online", link: "/site/apply?type=training-enrollment&project=training" },
    { title: "Verify Certificate", link: "/site/verify" },
  ],
};

function avgDurationMonths(courses) {
  const months = courses.map((c) => Number(c.durationMonths)).filter((n) => n > 0);
  if (!months.length) return 0;
  return Math.round(months.reduce((a, b) => a + b, 0) / months.length);
}
