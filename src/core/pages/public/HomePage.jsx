import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useInView } from "framer-motion";
import {
  GraduationCap, Briefcase, Stethoscope, Heart, ArrowRight, Building2, Award,
  BookOpen, CalendarDays, CalendarClock, Quote, Megaphone, Users, Send, MessageCircle, Images,
  MapPin, Phone, Mail, CheckCircle2, Newspaper, Target, Eye, Play, ChevronLeft, ChevronRight, X,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Input } from "../../../components/ui/input";
import { FormField, Textarea, Modal, useToast } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { useLang } from "../../context/LanguageContext.jsx";

// ---------------------------------------------------------------------------
// PHCTP NGO landing page. Section order is fixed by design (top → bottom):
//   1. Hero banner SLIDER (multiple CMS slides, auto-rotating, cross-fade)
//   2. Live Impact Counter Bar (animated count-up, 100% CMS-controlled)
//   3. Three Core Programmes (School / PHCTP / Primary Health Care)
//   4. Notice Board & Recent News (2-column split)
//   5. Success Stories
//   6. Remaining CMS sections (chairman message, mission, gallery, blog, …)
// Every word comes from GET /api/public/home (+ /news) — nothing is hard-coded.
// All movement is driven by framer-motion so no part of the page looks static.
// ---------------------------------------------------------------------------

const PROJECT_ICON = { school: GraduationCap, training: Briefcase, medical: Stethoscope, general: Heart };

// Icon keys an Impact Counter card may use (Super Admin picks one per card).
const IMPACT_ICON = {
  school: GraduationCap, training: Briefcase, medical: Stethoscope, heart: Heart,
  staff: Users, users: Users, award: Award, building: Building2, donor: Heart, patients: Stethoscope,
};
const IMPACT_ACCENTS = [
  "text-emerald-600 dark:text-emerald-400",
  "text-amber-600 dark:text-amber-400",
  "text-sky-600 dark:text-sky-400",
  "text-rose-600 dark:text-rose-400",
];

// The three flagship programmes — each links to its own dedicated in-app
// landing page (school / training / medical), so links stay INTERNAL.
const PROGRAMMES = [
  { key: "school", to: "/school", icon: GraduationCap, labelKey: "prog.school", descKey: "prog.school.desc", external: false },
  { key: "training", to: "/site/training", icon: Briefcase, labelKey: "prog.training", descKey: "prog.training.desc", external: false },
  { key: "medical", to: "/site/medical", icon: Stethoscope, labelKey: "prog.medical", descKey: "prog.medical.desc", external: false },
];

// A CMS-authored link is external when it is an absolute http(s) URL.
const isExternalHref = (href) => /^(https?:)?\/\//i.test(String(href || "").trim());

// --- Animation primitives --------------------------------------------------

// Scroll-reveal wrapper: fades + lifts its children into view once. Exported so
// the training/medical/transparency pages can reuse the exact same motion.
export function Reveal({ children, delay = 0, className }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

// Animated count-up number: counts from 0 → value the first time it scrolls
// into view, so the Impact Stats bar feels alive instead of static.
export function CountUp({ value = 0, suffix = "", duration = 1600, className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [display, setDisplay] = useState(0);
  const target = Number(value) || 0;

  useEffect(() => {
    if (!inView || target === 0) { if (inView) setDisplay(target); return undefined; }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, duration]);

  return <span ref={ref} className={className}>{display.toLocaleString()}{suffix}</span>;
}

// Card hover-lift wrapper (subtle spring so cards feel interactive).
export function HoverLift({ children, className }) {
  return (
    <motion.div className={className} whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>
      {children}
    </motion.div>
  );
}

// --- About image slider (up to 10 images) ----------------------------------
// Auto-playing cross-fade slider with dot/thumbnail controls and a click-to-
// zoom lightbox. Shared by the home page's About section and /site/about.
export function AboutSlider({ images = [] }) {
  const slides = (images || []).filter((i) => i && i.image);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(null);
  const count = slides.length;

  useEffect(() => {
    if (count <= 1) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => clearInterval(id);
  }, [count]);

  useEffect(() => { if (index >= count) setIndex(0); }, [count, index]);

  if (!count) return null;
  const go = (dir) => setIndex((i) => (i + dir + count) % count);
  const active = slides[index] || {};

  return (
    <div>
      <div className="relative isolate aspect-video overflow-hidden rounded-xl border bg-muted">
        <AnimatePresence initial={false}>
          <motion.img
            key={index}
            src={active.image}
            alt={active.caption || ""}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            onClick={() => setLightbox(active)}
            className="absolute inset-0 h-full w-full cursor-zoom-in object-cover"
          />
        </AnimatePresence>
        {active.caption && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3">
            <span className="text-sm font-medium text-white">{active.caption}</span>
          </div>
        )}
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous image" className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next image" className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"><ChevronRight className="h-5 w-5" /></button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="mt-3">
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {slides.map((s, i) => (
              <button key={i} type="button" onClick={() => setIndex(i)} aria-label={`Image ${i + 1}`} className={`aspect-square overflow-hidden rounded-md border-2 transition ${i === index ? "border-emerald-600" : "border-transparent opacity-70 hover:opacity-100"}`}>
                <img src={s.image} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-center gap-2">
            {slides.map((_, i) => (
              <button key={i} type="button" onClick={() => setIndex(i)} aria-label={`Go to image ${i + 1}`} className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-emerald-600" : "w-2 bg-muted-foreground/40 hover:bg-muted-foreground/70"}`} />
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {lightbox && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLightbox(null)}>
            <button type="button" aria-label="Close" className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25" onClick={() => setLightbox(null)}><X className="h-5 w-5" /></button>
            <motion.img src={lightbox.image} alt={lightbox.caption || ""} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="max-h-[85vh] max-w-5xl rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- About block -----------------------------------------------------------
// Story + Mission/Vision + leadership message + the image slider. One source
// (GET /api/public/about) feeds both the home section and /site/about.
export function AboutBlock({ about: aboutProp = {} }) {
  const about = aboutProp || {};
  const images = (about.images || []).filter((i) => i && i.image);
  const hasMission = Boolean(about.missionText || about.missionTitle);
  const hasVision = Boolean(about.visionText || about.visionTitle);
  const hasLeadership = Boolean(about.leadershipMessage || about.leadershipName);
  return (
    <div className="grid lg:grid-cols-2 gap-10 items-start">
      <div className="space-y-4">
        {about.story && <div className="text-muted-foreground leading-relaxed whitespace-pre-line">{about.story}</div>}
        {(hasMission || hasVision) && (
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            {hasMission && (
              <Card className="p-5">
                <div className="h-10 w-10 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-3"><Target className="h-5 w-5" /></div>
                <h3 className="font-semibold">{about.missionTitle || "Our Mission"}</h3>
                {about.missionText && <p className="text-sm text-muted-foreground mt-1">{about.missionText}</p>}
              </Card>
            )}
            {hasVision && (
              <Card className="p-5">
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3"><Eye className="h-5 w-5" /></div>
                <h3 className="font-semibold">{about.visionTitle || "Our Vision"}</h3>
                {about.visionText && <p className="text-sm text-muted-foreground mt-1">{about.visionText}</p>}
              </Card>
            )}
          </div>
        )}
        {hasLeadership && (
          <Card className="p-5">
            <Quote className="h-6 w-6 text-emerald-600/60 mb-2" />
            {about.leadershipMessage && <p className="text-sm text-muted-foreground italic whitespace-pre-line">{about.leadershipMessage}</p>}
            <div className="mt-4 flex items-center gap-3">
              {about.leadershipPhoto
                ? <img src={about.leadershipPhoto} alt={about.leadershipName || ""} className="h-12 w-12 rounded-full object-cover border" />
                : <div className="h-12 w-12 rounded-full bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center"><Users className="h-5 w-5" /></div>}
              <div className="leading-tight">
                {about.leadershipName && <div className="font-semibold">{about.leadershipName}</div>}
                {about.leadershipTitle && <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{about.leadershipTitle}</div>}
              </div>
            </div>
          </Card>
        )}
      </div>
      <AboutSlider images={images} />
    </div>
  );
}

// --- Gallery grid ----------------------------------------------------------
// A clean 4-column grid of photo cards (image + heading + paragraph). The 8-card
// home preview and the full /site/gallery page share this renderer.
export function GalleryGrid({ items = [], limit = 8 }) {
  const [lightbox, setLightbox] = useState(null);
  const list = limit ? (items || []).slice(0, limit) : (items || []);
  if (!items || items.length === 0) {
    return <Card className="p-6 text-sm text-muted-foreground text-center">Gallery photos will appear here once added from the CMS.</Card>;
  }
  return (
    <>
      <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((it, i) => (
          <Reveal key={it._id || i} delay={(i % 4) * 0.05}>
            <HoverLift className="h-full">
              <Card className="p-0 overflow-hidden h-full flex flex-col">
                <button type="button" onClick={() => setLightbox(it)} className="group block aspect-video overflow-hidden bg-muted">
                  {it.image ? (
                    <img src={it.image} alt={it.title || ""} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-muted-foreground"><Images className="h-8 w-8" /></span>
                  )}
                </button>
                <div className="p-4 flex-1">
                  {it.title && <h3 className="font-semibold line-clamp-2">{it.title}</h3>}
                  {it.text && <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{it.text}</p>}
                </div>
              </Card>
            </HoverLift>
          </Reveal>
        ))}
      </div>
      <AnimatePresence>
        {lightbox && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLightbox(null)}>
            <button type="button" aria-label="Close" className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25" onClick={() => setLightbox(null)}><X className="h-5 w-5" /></button>
            <motion.div className="w-full max-w-4xl" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.stopPropagation()}>
              {lightbox.image && <img src={lightbox.image} alt={lightbox.title || ""} className="max-h-[80vh] w-full rounded-xl object-contain" />}
              {lightbox.title && <p className="mt-3 text-center font-medium text-white">{lightbox.title}</p>}
              {lightbox.text && <p className="mt-1 text-center text-sm text-white/80">{lightbox.text}</p>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// --- Hero slider -----------------------------------------------------------

export function HeroSlider({ slides, org, page, t }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  useEffect(() => {
    if (count <= 1) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(id);
  }, [count]);

  const go = (dir) => setIndex((i) => (i + dir + count) % count);
  const active = slides[index] || {};

  return (
    <section className="relative isolate overflow-hidden bg-slate-900 text-white">
      {/* Cross-fading slide backgrounds */}
      <AnimatePresence initial={false}>
        <motion.div
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="absolute inset-0"
        >
          {active.image && (
            <>
              {/* Soft blurred fill so the sides never look empty */}
              <img src={active.image} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover blur-xl scale-110 opacity-35" />
              {/* Full, uncropped picture / logo on top */}
              <img src={active.image} alt="" className="relative h-full w-full object-contain object-center" />
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/45 via-slate-900/25 to-slate-950/45" />

      <div className="relative mx-auto max-w-7xl px-4 py-20 md:py-28">
        <div className="max-w-3xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            >
              <Badge className="bg-emerald-600 text-white border-0 mb-4 shadow-sm">{page?.hero?.eyebrow || "PHCTP — VOCATIONAL TRAINING PROJECT"}</Badge>
              <h1 className="text-3xl md:text-5xl font-extrabold leading-tight text-white [text-shadow:0_2px_12px_rgba(2,6,23,0.65)]">
                {active.heading || page.title || org.name}
              </h1>
              <p className="mt-4 text-base md:text-lg text-slate-100 max-w-2xl [text-shadow:0_1px_8px_rgba(2,6,23,0.6)]">
                {active.subheading || org.about}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {active.ctaLabel ? (
                  <Button asChild size="lg" className="bg-emerald-600 text-white hover:bg-emerald-700">
                    <a href={active.ctaLink || "#programmes"}>{active.ctaLabel} <ArrowRight className="h-4 w-4" /></a>
                  </Button>
                ) : (
                  <Button asChild size="lg" className="bg-emerald-600 text-white hover:bg-emerald-700">
                    <a href="#programmes">{t("home.heroCta1")} <ArrowRight className="h-4 w-4" /></a>
                  </Button>
                )}
                <Button asChild size="lg" className="bg-amber-500 text-slate-900 hover:bg-amber-400">
                  <Link to="/site/donate"><Heart className="h-4 w-4" /> {t("home.heroCta2")}</Link>
                </Button>
              </div>
            </motion.div>
          </AnimatePresence>

          {count > 1 && (
            <div className="mt-10 flex items-center gap-2">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  className={`h-2.5 rounded-full transition-all ${i === index ? "w-8 bg-emerald-400" : "w-2.5 bg-white/40 hover:bg-white/70"}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25 border border-white/20"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25 border border-white/20"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
    </section>
  );
}

// --- Loading skeletons -----------------------------------------------------
// A shimmering placeholder that mirrors the real page (hero banner, stats bar,
// content cards) plus a branded pulse loader. Shown only during the initial
// warm-up so a cold Render backend never shows a blank "Loading website…".
function Skeleton({ className }) {
  return (
    <div className={`relative overflow-hidden ${className || ""}`}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/50 to-transparent dark:via-white/20" />
    </div>
  );
}

function BrandPulse() {
  return (
    <div className="mt-12 flex items-center gap-3">
      <span className="relative inline-flex h-10 w-10 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-emerald-500/40 animate-ping" />
        <span className="absolute inset-0 rounded-full border-2 border-white/25 border-t-emerald-400 animate-spin" />
        <span className="relative h-3 w-3 rounded-full bg-emerald-400" />
      </span>
      <span className="text-sm font-medium text-slate-200">Loading website…</span>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="min-h-screen" aria-busy="true" aria-label="Loading website">
      {/* Hero banner placeholder */}
      <section className="relative isolate overflow-hidden bg-slate-900 text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/45 via-slate-900/25 to-slate-950/45" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 md:py-28">
          <div className="max-w-3xl space-y-5">
            <Skeleton className="h-6 w-40 rounded-full bg-white/15" />
            <Skeleton className="h-11 w-full max-w-2xl rounded-lg bg-white/15" />
            <Skeleton className="h-11 w-3/4 rounded-lg bg-white/15" />
            <Skeleton className="h-4 w-2/3 rounded bg-white/10" />
            <div className="flex flex-wrap gap-3 pt-4">
              <Skeleton className="h-12 w-36 rounded-md bg-white/15" />
              <Skeleton className="h-12 w-36 rounded-md bg-white/15" />
            </div>
          </div>
          <BrandPulse />
        </div>
      </section>

      {/* Stats counter placeholders */}
      <section className="border-b bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Card key={i} className="p-5">
                <Skeleton className="mb-3 h-6 w-6 rounded-lg bg-muted" />
                <Skeleton className="mb-2 h-8 w-20 rounded bg-muted" />
                <Skeleton className="h-3 w-24 rounded bg-muted" />
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Content card skeletons */}
      <section>
        <div className="mx-auto max-w-7xl space-y-12 px-4 py-14">
          <div className="mx-auto max-w-md space-y-3 text-center">
            <Skeleton className="mx-auto h-5 w-32 rounded-full bg-muted" />
            <Skeleton className="mx-auto h-8 w-64 rounded bg-muted" />
          </div>
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Card key={i} className="overflow-hidden p-0">
                <Skeleton className="aspect-video w-full bg-muted" />
                <div className="space-y-2 p-4">
                  <Skeleton className="h-4 w-3/4 rounded bg-muted" />
                  <Skeleton className="h-3 w-full rounded bg-muted" />
                  <Skeleton className="h-3 w-5/6 rounded bg-muted" />
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  const { money, date, org: orgCfg } = useOrgConfig();
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [allNews, setAllNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timedOut, setTimedOut] = useState(false);

  // 3-second cold-start guard: after 3s stop blocking and render the fallback
  // hero + sections, then seamlessly hydrate with live CMS data when it lands.
  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), 3000);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([
      pub.get("/home").then((r) => r.data).catch(() => null),
      // A fuller news list so the Notice Board and News & Events columns each
      // have enough rows (the /home payload only carries the latest four).
      // panel=public → only Public Website (Global) notices, never other panels.
      pub.get("/news", { params: { panel: "public" } }).then((r) => r.data?.items || []).catch(() => []),
    ])
      .then(([home, news]) => {
        if (!alive) return;
        setData(home);
        setAllNews(news);
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  // CMS blocks that are NOT one of the fixed sections above. `stats` and
  // `services` are dropped because the Impact Bar and the Programmes grid
  // already render the very same data. `about`/`gallery` blocks are dropped
  // too — the dedicated About/Gallery sections below render that content.
  const sections = useMemo(
    () => [...(data?.page?.sections || [])]
      .filter((s) => s.isActive !== false && s.type !== "stats" && s.type !== "services" && s.type !== "about" && s.type !== "gallery")
      .sort((a, b) => (a.order || 0) - (b.order || 0)),
    [data],
  );

  // Show the skeleton only during the first few seconds of warm-up. After the
  // 4s guard we render the fallback hero & sections immediately (never blocking
  // on a cold backend) and hydrate as soon as the live data lands.
  if (loading && !timedOut) return <HomeSkeleton />;

  const {
    page = {},
    stats = {},
    services = [],
    news = [],
    stories = [],
    impactCounters = [],
    about: aboutRaw = null,
    gallery: galleryRaw = null,
  } = data || {};
  // Use the CMS organization when present, else the OrgConfig profile, so the
  // hero and sections still render during a cold start.
  const org = data?.organization || orgCfg || {};
  // The API returns `about: null` / `gallery: null` until content exists, so
  // normalize both to safe empty values before anything reads them.
  const about = aboutRaw || {};
  const gallery = Array.isArray(galleryRaw) ? galleryRaw : [];
  const hero = page.hero || {};

  // Hero slides: prefer the CMS slider (capped at 5 background images), else
  // fall back to the single hero fields so an install with no slides still
  // renders a proper banner.
  const cmsSlides = (hero.slides || []).filter((s) => s && (s.image || s.heading || s.subheading)).slice(0, 5);
  const slides = cmsSlides.length
    ? cmsSlides
    : [{ image: hero.image, heading: hero.heading, subheading: hero.subheading, ctaLabel: hero.ctaLabel, ctaLink: hero.ctaLink }];

  // About content — use the CMS singleton when populated, else fall back to the
  // org profile's short "about" text so the section is never empty.
  const hasAbout = Boolean(about.story || about.missionText || about.visionText || about.leadershipMessage || (about.images || []).length);
  const aboutBlock = hasAbout
    ? about
    : { heading: about.heading || "About PHCTP", subheading: about.subheading, story: org.about };

  // CMS-controlled impact cards; a safe dictionary fallback keeps the bar
  // populated on a fresh install before the Super Admin edits the counters.
  const impactCards = impactCounters.length
    ? impactCounters
    : [
        { label: t("stat.branches"), icon: "building", value: stats.branches },
        { label: t("stat.students"), icon: "school", value: stats.students },
        { label: t("stat.trainees"), icon: "training", value: stats.trainees },
        { label: t("stat.patients"), icon: "medical", value: stats.patients },
      ];

  const newsItems = allNews.length ? allNews : news;
  const notices = newsItems.filter((n) => String(n.category || "").toLowerCase() === "notice");
  const newsEvents = newsItems.filter((n) => String(n.category || "").toLowerCase() !== "notice");

  // Programme description: prefer the CMS service copy, else the dictionary.
  const programmeDesc = (key, fallbackKey) =>
    services.find((s) => s.projectKey === key && s.description)?.description || t(fallbackKey);

  return (
    <div>
      {/* 1. Hero banner slider — multiple dynamic CMS slides, auto-rotating. */}
      <HeroSlider slides={slides} org={org} page={page} t={t} />

      {/* 2. Live Impact Counter Bar — 100% CMS-controlled cards with animated
             count-up. Each card is either a live DB count or a custom value. */}
      <section className="border-b bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {impactCards.map((c, i) => {
              const Icon = IMPACT_ICON[c.icon] || Building2;
              return (
                <Reveal key={c._id || c.label || i} delay={i * 0.07}>
                  <HoverLift>
                    <Card className="p-5">
                      <Icon className={`h-6 w-6 mb-2 ${IMPACT_ACCENTS[i % IMPACT_ACCENTS.length]}`} />
                      <div className="text-3xl font-extrabold">
                        <CountUp value={c.value} suffix={c.suffix || ""} />
                      </div>
                      <div className="text-sm text-muted-foreground mt-0.5">{c.label}</div>
                    </Card>
                  </HoverLift>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Three Core Programmes — animated cards linking to the 3 landing pages. */}
      <section id="programmes" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <Reveal className="text-center mb-8">
            <p className="text-sm font-semibold brand-subheading">{t("home.programmesSub")}</p>
            <h2 className="text-2xl md:text-3xl font-bold brand-heading">{t("home.programmes")}</h2>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {PROGRAMMES.map((p, i) => (
              <Reveal key={p.key} delay={i * 0.08}>
                <HoverLift className="h-full">
                  <Card className="flex flex-col p-6 h-full">
                    <div className="h-12 w-12 rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-4">
                      <p.icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-semibold text-lg">{t(p.labelKey)}</h3>
                    <p className="text-sm text-muted-foreground mt-2 flex-1">{programmeDesc(p.key, p.descKey)}</p>
                    <Button asChild className="mt-5 bg-emerald-600 text-white hover:bg-emerald-700">
                      {p.external
                        ? <a href={p.to}>{t("home.viewProject")} <ArrowRight className="h-4 w-4" /></a>
                        : <Link to={p.to}>{t("home.viewProject")} <ArrowRight className="h-4 w-4" /></Link>}
                    </Button>
                  </Card>
                </HoverLift>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3b. About PHCTP — story, mission/vision, leadership message and an
             image slider (up to 10 images). Fed by the About CMS singleton. */}
      <section id="about" className="scroll-mt-20 border-b bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <Reveal className="text-center mb-10">
            <p className="text-sm font-semibold brand-subheading">{aboutBlock.subheading || "Who we are"}</p>
            <h2 className="text-2xl md:text-3xl font-bold brand-heading">{aboutBlock.heading || "About PHCTP"}</h2>
          </Reveal>
          <AboutBlock about={aboutBlock} />
          <div className="mt-8 text-center">
            <Button asChild variant="outline"><Link to="/site/about">Learn more <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </div>
      </section>

      {/* 4. Notice Board & Recent News (2-column split) */}
      <section className="bg-muted/40 border-y">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <div className="grid lg:grid-cols-2 gap-10">
            {/* Live Notice Board */}
            <Reveal>
              <div>
                <div className="flex items-center gap-2 mb-5">
                  <Megaphone className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <h2 className="text-2xl font-bold brand-heading">{t("home.noticeBoard")}</h2>
                </div>
                {notices.length === 0 ? (
                  <Card className="p-6 text-sm text-muted-foreground">{t("home.noticesEmpty")}</Card>
                ) : (
                  <Card className="divide-y">
                    {notices.slice(0, 5).map((n) => (
                      <div key={n._id} className="flex items-center gap-3 p-4">
                        <div className="h-9 w-9 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Megaphone className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{n.title}</p>
                          <span className="text-xs text-muted-foreground">{date(n.publishedAt)}</span>
                        </div>
                        <Link to={`/site/news/${n.slug}`} className="text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline shrink-0">
                          View
                        </Link>
                      </div>
                    ))}
                  </Card>
                )}
              </div>
            </Reveal>

            {/* News & Events */}
            <Reveal delay={0.1}>
              <div>
                <div className="flex items-center gap-2 mb-5">
                  <CalendarDays className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <h2 className="text-2xl font-bold brand-heading">{t("home.newsEvents")}</h2>
                </div>
                {newsEvents.length === 0 ? (
                  <Card className="p-6 text-sm text-muted-foreground">{t("home.newsEmpty")}</Card>
                ) : (
                  <div className="space-y-4">
                    {newsEvents.slice(0, 4).map((n) => (
                      <Link key={n._id} to={`/site/news/${n.slug}`} className="block">
                        <Card className="p-4 flex gap-4 hover:shadow-md transition-shadow">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="capitalize">{n.category || "news"}</Badge>
                              <span className="text-xs text-muted-foreground">{date(n.publishedAt)}</span>
                            </div>
                            <h3 className="font-medium mt-1 truncate">{n.title}</h3>
                            {n.excerpt && <p className="text-sm text-muted-foreground line-clamp-2">{n.excerpt}</p>}
                          </div>
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 5. Success Stories — CMS-authored community impact cards. */}
      <section>
        <div className="mx-auto max-w-7xl px-4 py-14">
          <Reveal className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold brand-heading">{t("home.successStories")}</h2>
          </Reveal>
          {stories.length === 0 ? (
            <Card className="p-6 text-sm text-muted-foreground text-center max-w-2xl mx-auto">{t("home.storiesEmpty")}</Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {stories.slice(0, 6).map((s, i) => (
                <Reveal key={s._id} delay={i * 0.06}>
                  <HoverLift className="h-full">
                    <Card className="p-6 flex flex-col h-full">
                      <Quote className="h-6 w-6 text-emerald-600/60 mb-3" />
                      <p className="text-sm text-muted-foreground flex-1">{s.story}</p>
                      <div className="mt-4 flex items-center gap-2">
                        <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <div className="leading-tight">
                          <div className="text-sm font-semibold">{s.personName || s.title}</div>
                          {s.title && s.personName && <div className="text-xs text-muted-foreground">{s.title}</div>}
                        </div>
                      </div>
                    </Card>
                  </HoverLift>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5b. Photo Gallery — 4-column grid showing the latest 8 CMS photos
             (image + heading + paragraph), each clickable for a lightbox view. */}
      <section id="gallery" className="scroll-mt-20 bg-muted/40 border-y">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <Reveal className="text-center mb-8">
            <p className="text-sm font-semibold brand-subheading">Moments &amp; memories</p>
            <h2 className="text-2xl md:text-3xl font-bold brand-heading">Gallery</h2>
          </Reveal>
          <GalleryGrid items={gallery} limit={8} />
          {gallery.length > 8 && (
            <div className="mt-8 text-center">
              <Button asChild variant="outline"><Link to="/site/gallery">View all photos <ArrowRight className="h-4 w-4" /></Link></Button>
            </div>
          )}
        </div>
      </section>

      {/* 6. Remaining CMS sections (chairman message, mission, gallery, blog…) */}
      {sections.map((section, i) => (
        <Reveal key={section.key || section.title || i}>
          <CmsSection section={section} stats={stats} services={services} news={newsItems} org={org} money={money} date={date} />
        </Reveal>
      ))}
    </div>
  );
}

// --- helpers ---------------------------------------------------------------

function feeOf(course, money) {
  const fee = course.feeOptions?.total ?? course.feeOptions?.admission ?? null;
  if (!fee) return null;
  return money ? money(fee) : `৳ ${Number(fee).toLocaleString("en-US")}`;
}

// Dedicated landing pages for the three programmes.
const PROGRAMME_LANDING = { school: "/school", training: "/site/training", medical: "/site/medical" };

// Resolve a CMS-authored link to a real in-app route:
//   • external URLs and links already targeting a top-level app route
//     (/site, /school, /verify) are returned unchanged;
//   • legacy programme links (/projects/school|training|medical) are mapped to
//     the dedicated landing pages;
//   • everything else is treated as relative to the public site (/site/...).
export function cmsLink(link, fallback = "/site") {
  if (!link) return fallback;
  const l = String(link).trim();
  if (/^(https?:)?\/\//i.test(l)) return l;
  const m = l.match(/^\/?projects\/(school|training|medical)(\/)?$/i);
  if (m) return PROGRAMME_LANDING[m[1].toLowerCase()];
  if (/^\/(site|school|verify)(\/|$|\?)/.test(l)) return l;
  return `/site${l.startsWith("/") ? l : `/${l}`}`;
}

// Turn a YouTube / Vimeo watch link into an embeddable player URL (else "").
function embedUrl(url) {
  const u = String(url || "");
  const yt = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = u.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return "";
}
const isVideoLink = (link) => /youtu|vimeo|\.mp4|video|\/videos?\//i.test(String(link || ""));

export function Section({ title, subtitle, muted, action, children }) {
  return (
    <section className={muted ? "bg-muted/40 border-y" : ""}>
      <div className="mx-auto max-w-7xl px-4 py-14">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            {subtitle && <p className="text-sm font-semibold brand-subheading">{subtitle}</p>}
            <h2 className="text-2xl font-bold brand-heading">{title}</h2>
          </div>
          {action && <Button asChild variant="outline"><Link to={action.to}>{action.label} <ArrowRight className="h-4 w-4" /></Link></Button>}
        </div>
        {children}
      </div>
    </section>
  );
}

// --- FAQ accordion ---------------------------------------------------------
// Clickable expandable Q&A list. item.title = question, item.text = answer.
export function FaqAccordion({ items = [], theme = "default" }) {
  const [open, setOpen] = useState(0);
  const list = (items || []).filter((it) => it && (it.title || it.text));
  if (!list.length) return null;
  const chev = theme === "medical" ? "text-teal-600" : "text-emerald-600";
  const shell = theme === "medical"
    ? "divide-y divide-teal-100 dark:divide-teal-900/40 rounded-3xl border border-teal-100 dark:border-teal-900/40 bg-card shadow-sm"
    : "divide-y divide-border rounded-xl border bg-card shadow-sm";
  return (
    <div className={`w-full max-w-none ${shell}`}>
      {list.map((it, i) => {
        const isOpen = open === i;
        return (
          <div key={it._id || i}>
            <button type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
              <span className="font-medium">{it.title}</span>
              <ChevronRight className={`h-5 w-5 shrink-0 transition-transform duration-200 ${chev} ${isOpen ? "rotate-90" : ""}`} />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="overflow-hidden">
                  <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{it.text}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

// --- Call-to-action banner -------------------------------------------------
// Full-width, multi-layered card (gradient + pattern + glow) with prominent
// primary buttons and a WhatsApp button. `theme` picks the visual identity.
const CTA_THEMES = {
  training: {
    bg: "from-emerald-700 via-emerald-600 to-teal-600",
    glowA: "bg-amber-400/30", glowB: "bg-emerald-300/25",
    pattern: "[background-image:linear-gradient(rgba(255,255,255,0.10)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.10)_1px,transparent_1px)] [background-size:28px_28px]",
    chip: "bg-white/15 text-white ring-1 ring-white/25",
    primary: "bg-amber-400 text-slate-900 hover:bg-amber-300",
    wrap: "rounded-2xl",
  },
  medical: {
    bg: "from-teal-700 via-teal-600 to-emerald-500",
    glowA: "bg-rose-300/25", glowB: "bg-white/20",
    pattern: "[background-image:radial-gradient(rgba(255,255,255,0.16)_1.5px,transparent_1.5px)] [background-size:22px_22px]",
    chip: "bg-white/20 text-white ring-1 ring-white/30",
    primary: "bg-white text-[var(--brand-primary-800)] hover:bg-white/90",
    wrap: "rounded-[2rem]",
  },
  default: {
    bg: "from-emerald-700 via-emerald-600 to-teal-600",
    glowA: "bg-amber-400/30", glowB: "bg-white/20",
    pattern: "[background-image:radial-gradient(rgba(255,255,255,0.14)_1.5px,transparent_1.5px)] [background-size:24px_24px]",
    chip: "bg-white/15 text-white ring-1 ring-white/25",
    primary: "bg-amber-400 text-slate-900 hover:bg-amber-300",
    wrap: "rounded-2xl",
  },
};

export function CtaBanner({ section = {}, org = {}, theme = "default", fallbackLink = "/site/donate", eyebrow }) {
  const T = CTA_THEMES[theme] || CTA_THEMES.default;
  const buttons = section.items?.length ? section.items : [{ title: "Apply now", link: fallbackLink }];
  let wa = String(org.whatsapp || org.hotline || org.phone || "").replace(/[^\d]/g, "");
  if (wa.startsWith("0")) wa = `88${wa}`;
  const hasWaItem = buttons.some((b) => /whatsapp|wa\.me/i.test(`${b.title || ""} ${b.link || ""}`));
  return (
    <section className="w-full">
      <div className="mx-auto max-w-7xl px-4 py-14">
        <div className={`relative isolate w-full overflow-hidden bg-gradient-to-br ${T.bg} ${T.wrap} text-white shadow-xl`}>
          <div className={`pointer-events-none absolute inset-0 -z-10 ${T.pattern}`} />
          <div className={`pointer-events-none absolute -right-16 -top-20 -z-10 h-72 w-72 rounded-full blur-3xl ${T.glowA}`} />
          <div className={`pointer-events-none absolute -bottom-24 -left-10 -z-10 h-72 w-72 rounded-full blur-3xl ${T.glowB}`} />
          <div className="grid w-full gap-8 px-6 py-12 md:grid-cols-[1.4fr_1fr] md:items-center md:px-12 md:py-14">
            <div className="w-full">
              {(eyebrow || section.subtitle) && (
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${T.chip}`}>{eyebrow || section.subtitle}</span>
              )}
              <h2 className="mt-3 text-3xl font-extrabold leading-tight md:text-4xl">{section.title}</h2>
              {section.body && <p className="mt-3 w-full text-base text-white/90 md:text-lg">{section.body}</p>}
            </div>
            <div className="flex w-full flex-col gap-3">
              {buttons.map((b, i) => {
                const href = cmsLink(b.link, fallbackLink);
                const cls = i === 0 ? T.primary : "bg-white/15 text-white ring-1 ring-white/40 hover:bg-white/25";
                return (
                  <Button key={i} asChild size="lg" className={`h-12 w-full justify-between text-base font-semibold ${cls}`}>
                    {isExternalHref(href) ? <a href={href}>{b.title} <ArrowRight className="h-5 w-5" /></a> : <Link to={href}>{b.title} <ArrowRight className="h-5 w-5" /></Link>}
                  </Button>
                );
              })}
              {wa && !hasWaItem && (
                <Button asChild size="lg" className="h-12 w-full justify-between bg-[#25D366] text-base font-semibold text-white hover:bg-[#1ebe5a]">
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">WhatsApp us <MessageCircle className="h-5 w-5" /></a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


export function CmsSection({ section, stats = {}, services = [], org = {}, courses = [], doctors = [], news = [], money, date }) {
  // All hooks must run unconditionally at the top of the component, before the
  // per-type early returns below.
  const toast = useToast();
  const [openArticle, setOpenArticle] = useState(null);
  const [galleryFilter, setGalleryFilter] = useState("all");
  const [lightbox, setLightbox] = useState(null);
  const [contact, setContact] = useState({ name: "", phone: "", email: "", message: "" });
  const [contactSaving, setContactSaving] = useState(false);
  const [contactDone, setContactDone] = useState(false);
  const fmtDate = date || ((v) => (v ? new Date(v).toLocaleDateString() : ""));

  const sendContact = async (e) => {
    e.preventDefault();
    if (!contact.name || !contact.message) { toast.error("Name and message are required."); return; }
    setContactSaving(true);
    try {
      await pub.post("/contact", contact);
      setContactDone(true);
      setContact({ name: "", phone: "", email: "", message: "" });
      toast.success("Message sent. We'll get back to you soon.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not send the message. Please try again.");
    } finally {
      setContactSaving(false);
    }
  };

  if (section.type === "courses") {
    return (
      <Section title={section.title} subtitle={section.subtitle} action={{ to: "/site/courses", label: "View all courses" }}>
        {section.body && <p className="text-muted-foreground mb-5 w-full max-w-none">{section.body}</p>}
        {courses.length === 0 ? (
          <p className="text-muted-foreground">Courses will appear here once the training admin publishes them.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.slice(0, 9).map((c) => (
              <HoverLift key={c._id} className="h-full">
                <Card className="p-5 flex flex-col h-full">
                  <BookOpen className="h-6 w-6 text-emerald-700 dark:text-emerald-400 mb-3" />
                  <h3 className="font-semibold">{c.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{c.code}</p>
                  {c.description && <p className="text-sm text-muted-foreground mt-2 flex-1 line-clamp-3">{c.description}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {c.durationMonths ? <Badge variant="secondary">{c.durationMonths} months</Badge> : null}
                    {c.level ? <Badge variant="outline" className="capitalize">{c.level}</Badge> : null}
                    {feeOf(c, money) ? <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">{feeOf(c, money)}</span> : null}
                  </div>
                  <Button asChild size="sm" className="mt-4 w-full">
                    <Link to={`/site/admission?courseId=${c._id}`}>
                      Apply for this course <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </Card>
              </HoverLift>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section.type === "doctors") {
    return (
      <Section title={section.title} subtitle={section.subtitle} action={{ to: "/site/doctors", label: "All doctors" }}>
        {section.body && <p className="text-muted-foreground mb-5 w-full max-w-none">{section.body}</p>}
        {doctors.length === 0 ? (
          <p className="text-muted-foreground">Doctors will appear here once published by the medical admin.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {doctors.slice(0, 8).map((d) => (
              <HoverLift key={d._id} className="h-full">
                <Card className="p-5 text-center flex flex-col h-full">
                  <div className="h-14 w-14 rounded-full bg-rose-600/10 text-rose-700 dark:text-rose-400 flex items-center justify-center mx-auto mb-3">
                    <Stethoscope className="h-7 w-7" />
                  </div>
                  <h3 className="font-semibold">{d.name}</h3>
                  <p className="text-sm text-muted-foreground">{d.specialization}</p>
                  {d.qualification && <p className="text-xs text-muted-foreground mt-0.5">{d.qualification}</p>}
                  {d.consultationFee ? <p className="mt-2 text-sm font-medium text-rose-700 dark:text-rose-400">{money ? money(d.consultationFee) : d.consultationFee}</p> : null}
                  <Button asChild size="sm" className="mt-4 w-full">
                    <Link to={`/site/apply?type=doctor-appointment&project=medical&doctorId=${d._id}`}>
                      <CalendarClock className="h-4 w-4" /> Book appointment
                    </Link>
                  </Button>
                </Card>
              </HoverLift>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section.type === "text") {
    return (
      <Section title={section.title} subtitle={section.subtitle}>
        <div className="w-full space-y-6">
          <div className="w-full space-y-3 text-muted-foreground leading-relaxed whitespace-pre-line">{section.body}</div>
          {org.about && (
            <Card className="w-full p-5">
              <h4 className="font-semibold mb-2">{org.shortName || org.name}</h4>
              <p className="text-sm text-muted-foreground">{org.about}</p>
            </Card>
          )}
        </div>
      </Section>
    );
  }

  if (section.type === "services") {
    const items = section.items?.length ? section.items : services.map((s) => ({ title: s.title, text: s.description, link: s.link, icon: s.icon }));
    return (
      <Section title={section.title} subtitle={section.subtitle}>
        {section.body && <p className="text-muted-foreground mb-5 w-full max-w-none">{section.body}</p>}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => {
            const Icon = PROJECT_ICON[it.icon] || Heart;
            const body = (
              <HoverLift className="h-full">
                <Card className="h-full p-5">
                  <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold">{it.title}</h3>
                  {it.text && <p className="text-sm text-muted-foreground mt-1">{it.text}</p>}
                  {it.label && <Badge variant="secondary" className="mt-3">{it.label}</Badge>}
                </Card>
              </HoverLift>
            );
            return it.link
              ? (isExternalHref(cmsLink(it.link))
                  ? <a key={i} href={cmsLink(it.link)}>{body}</a>
                  : <Link key={i} to={cmsLink(it.link)}>{body}</Link>)
              : <div key={i}>{body}</div>;
          })}
        </div>
      </Section>
    );
  }

  if (section.type === "stats") {
    const live = [
      { label: "Students", value: stats.students },
      { label: "Trainees", value: stats.trainees },
      { label: "Patients served", value: stats.patients },
      { label: "Branches", value: stats.branches },
    ];
    const items = section.items?.length ? section.items.map((i) => ({ label: i.label || i.title, value: i.value })) : live;
    return (
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold brand-heading">{section.title}</h2>
            {section.subtitle && <p className="opacity-90 mt-1">{section.subtitle}</p>}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {items.map((s, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl md:text-4xl font-extrabold"><CountUp value={s.value} /></div>
                <div className="text-sm opacity-85 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "cta") {
    return <CtaBanner section={section} org={org} />;
  }


  // About GBSKS — history (body), Mission & Vision cards, then a 4-column grid
  // of highlight cards. All content is CMS-authored (Super Admin → Website CMS).
  if (section.type === "about") {
    const items = section.items || [];
    const highlights = [];
    let mission = null;
    let vision = null;
    items.forEach((it) => {
      const tag = String(it.label || it.icon || "").toLowerCase();
      if (/mission/.test(tag)) mission = it;
      else if (/vision/.test(tag)) vision = it;
      else highlights.push(it);
    });
    return (
      <Section title={section.title || "About us"} subtitle={section.subtitle}>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {section.body && <div className="text-muted-foreground leading-relaxed whitespace-pre-line">{section.body}</div>}
            {section.image && <img src={section.image} alt="" className="rounded-xl w-full object-cover border" />}
          </div>
          {(mission || vision) && (
            <div className="space-y-4">
              {mission && (
                <Card className="p-5">
                  <div className="h-10 w-10 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-3"><Target className="h-5 w-5" /></div>
                  <h3 className="font-semibold">{mission.title || "Our Mission"}</h3>
                  {mission.text && <p className="text-sm text-muted-foreground mt-1">{mission.text}</p>}
                </Card>
              )}
              {vision && (
                <Card className="p-5">
                  <div className="h-10 w-10 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3"><Eye className="h-5 w-5" /></div>
                  <h3 className="font-semibold">{vision.title || "Our Vision"}</h3>
                  {vision.text && <p className="text-sm text-muted-foreground mt-1">{vision.text}</p>}
                </Card>
              )}
            </div>
          )}
        </div>
        {highlights.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 mt-10">
            {highlights.map((it, i) => {
              const Icon = PROJECT_ICON[it.icon] || IMPACT_ICON[it.icon] || Heart;
              return (
                <HoverLift key={i} className="h-full">
                  <Card className="p-5 h-full">
                    <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3"><Icon className="h-6 w-6" /></div>
                    <h3 className="font-semibold">{it.title}</h3>
                    {it.text && <p className="text-sm text-muted-foreground mt-1">{it.text}</p>}
                  </Card>
                </HoverLift>
              );
            })}
          </div>
        )}
      </Section>
    );
  }

  // Chairman & Executive Committee messages — photo, name, designation and the
  // message itself. Each is a CMS item (Super Admin → Website CMS → section
  // type "Chairman / leadership message"). 100% editable, instant on save.
  if (section.type === "leadership") {
    const items = section.items || [];
    return (
      <Section title={section.title || "Message from the Chairman"} subtitle={section.subtitle}>
        {section.body && <p className="text-muted-foreground mb-6 w-full max-w-none">{section.body}</p>}
        {items.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">Leadership messages will appear here once added from the CMS.</Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((m, i) => (
              <HoverLift key={i} className="h-full">
                <Card className="p-6 h-full flex flex-col">
                  <Quote className="h-6 w-6 text-emerald-600/60 mb-3" />
                  <p className="text-sm text-muted-foreground flex-1 whitespace-pre-line italic">{m.text}</p>
                  <div className="mt-5 flex items-center gap-3">
                    {m.image ? (
                      <img src={m.image} alt={m.title} className="h-14 w-14 rounded-full object-cover border" />
                    ) : (
                      <div className="h-14 w-14 rounded-full bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center"><Users className="h-6 w-6" /></div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{m.title}</div>
                      {m.label && <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium truncate">{m.label}</div>}
                    </div>
                  </div>
                </Card>
              </HoverLift>
            ))}
          </div>
        )}
      </Section>
    );
  }

  // Photo & Video Gallery — filter tabs (All / Photos / Videos) + a smooth
  // lightbox with framer-motion. Every item is CMS-authored.
  if (section.type === "gallery") {
    const all = (section.items || []).map((it) => ({ ...it, _video: isVideoLink(it.link) }));
    const filtered = galleryFilter === "photos" ? all.filter((i) => !i._video)
      : galleryFilter === "videos" ? all.filter((i) => i._video)
      : all;
    const tabs = [
      { key: "all", label: "All" },
      { key: "photos", label: "Photos" },
      { key: "videos", label: "Videos" },
    ];
    return (
      <Section title={section.title || "Gallery"} subtitle={section.subtitle}>
        {section.body && <p className="text-muted-foreground mb-5 w-full max-w-none">{section.body}</p>}
        {all.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">Photos and videos will appear here once added from the CMS.</Card>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-6">
              {tabs.map((tb) => (
                <button
                  key={tb.key}
                  type="button"
                  onClick={() => setGalleryFilter(tb.key)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium border transition-colors ${galleryFilter === tb.key ? "bg-emerald-600 text-white border-emerald-600" : "bg-background text-muted-foreground hover:text-foreground"}`}
                >
                  {tb.label}
                </button>
              ))}
            </div>
            {filtered.length === 0 ? (
              <Card className="p-6 text-sm text-muted-foreground">No items in this filter yet.</Card>
            ) : (
              <motion.div layout className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filtered.map((it, i) => (
                  <motion.button
                    key={`${it.image || it.link || i}-${i}`}
                    type="button"
                    layout
                    onClick={() => setLightbox(it)}
                    whileHover={{ y: -5 }}
                    initial={{ opacity: 0, scale: 0.96 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.35 }}
                    className="group relative aspect-video overflow-hidden rounded-xl border bg-muted text-left"
                  >
                    {it.image ? (
                      <img src={it.image} alt={it.title || ""} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-muted-foreground"><Images className="h-8 w-8" /></div>
                    )}
                    {it._video && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition group-hover:bg-black/40">
                        <Play className="h-9 w-9 text-white" />
                      </div>
                    )}
                    {it.title && (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                        <span className="text-xs font-medium text-white line-clamp-1">{it.title}</span>
                      </div>
                    )}
                  </motion.button>
                ))}
              </motion.div>
            )}

            {/* Lightbox */}
            <AnimatePresence>
              {lightbox && (
                <motion.div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setLightbox(null)}
                >
                  <button
                    type="button"
                    aria-label="Close"
                    className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25"
                    onClick={() => setLightbox(null)}
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <motion.div
                    className="w-full max-w-4xl"
                    initial={{ opacity: 0, scale: 0.94, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {lightbox._video && embedUrl(lightbox.link) ? (
                      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                        <iframe src={embedUrl(lightbox.link)} title={lightbox.title || "Video"} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                      </div>
                    ) : lightbox._video && /\.mp4/i.test(lightbox.link || "") ? (
                      <video src={lightbox.link} controls className="w-full rounded-xl bg-black" />
                    ) : lightbox.image ? (
                      <img src={lightbox.image} alt={lightbox.title || ""} className="w-full rounded-xl object-contain max-h-[80vh]" />
                    ) : (
                      <a href={lightbox.link} target="_blank" rel="noreferrer" className="block text-center text-white underline">Open media</a>
                    )}
                    {lightbox.title && <p className="mt-3 text-center text-sm text-white/90">{lightbox.title}</p>}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </Section>
    );
  }

  // Blog & News — cover, title, date, summary, and a full-article modal.
  if (section.type === "blog") {
    const articles = news || [];
    return (
      <Section title={section.title || "Blog & News"} subtitle={section.subtitle} action={{ to: "/site/news", label: "All news" }}>
        {section.body && <p className="text-muted-foreground mb-5 w-full max-w-none">{section.body}</p>}
        {articles.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">Articles will appear here once published from the CMS.</Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.slice(0, 6).map((a) => (
              <HoverLift key={a._id} className="h-full">
                <Card className="flex flex-col overflow-hidden p-0 h-full">
                  <button type="button" onClick={() => setOpenArticle(a)} className="text-left">
                    {a.image ? (
                      <img src={a.image} alt={a.title} className="h-44 w-full object-cover" />
                    ) : (
                      <div className="h-44 w-full bg-gradient-to-br from-emerald-600/20 to-slate-900/20 flex items-center justify-center"><Newspaper className="h-10 w-10 text-emerald-700 dark:text-emerald-400" /></div>
                    )}
                    <div className="p-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5" />
                        <span>{fmtDate(a.publishedAt)}</span>
                        {a.category && <Badge variant="secondary" className="capitalize">{a.category}</Badge>}
                      </div>
                      <h3 className="font-semibold mt-2 line-clamp-2">{a.title}</h3>
                      {a.excerpt && <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{a.excerpt}</p>}
                      <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">Read more <ArrowRight className="h-4 w-4" /></span>
                    </div>
                  </button>
                </Card>
              </HoverLift>
            ))}
          </div>
        )}
        <Modal open={!!openArticle} onClose={() => setOpenArticle(null)} title={openArticle?.title} size="xl">
          {openArticle?.image && <img src={openArticle.image} alt={openArticle.title} className="w-full rounded-lg mb-4 object-cover max-h-80" />}
          <div className="text-xs text-muted-foreground mb-3">{fmtDate(openArticle?.publishedAt)}</div>
          <div className="text-sm leading-relaxed whitespace-pre-line text-foreground">{openArticle?.body || openArticle?.excerpt}</div>
        </Modal>
      </Section>
    );
  }

  // Top Donors & Testimonials ("Our Best Donors") — featured donors with avatar,
  // contribution highlight (label) and their quote/message.
  if (section.type === "testimonials" || section.type === "topDonors" || section.type === "donors") {
    const items = section.items?.length ? section.items : [];
    return (
      <Section title={section.title || "Our Best Donors"} subtitle={section.subtitle}>
        {section.body && <p className="text-muted-foreground mb-5 w-full max-w-none">{section.body}</p>}
        {items.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">Featured donors will appear here once added from the CMS.</Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((d, i) => (
              <HoverLift key={i} className="h-full">
                <Card className="p-6 flex flex-col h-full">
                  <div className="flex items-center gap-3">
                    {d.image ? (
                      <img src={d.image} alt={d.title} className="h-14 w-14 rounded-full object-cover" />
                    ) : (
                      <div className="h-14 w-14 rounded-full bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center"><Heart className="h-6 w-6" /></div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{d.title}</div>
                      {d.label && <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium truncate">{d.label}</div>}
                    </div>
                  </div>
                  {d.text && <p className="text-sm text-muted-foreground mt-4 flex-1 italic">“{d.text}”</p>}
                </Card>
              </HoverLift>
            ))}
          </div>
        )}
      </Section>
    );
  }

  // Contact Us & WhatsApp — 2-column: form (left) + org details & WhatsApp (right).
  if (section.type === "contact") {
    const wa = String(org.whatsapp || org.hotline || org.phone || "").replace(/[^\d]/g, "");
    return (
      <Section title={section.title || "Contact Us"} subtitle={section.subtitle}>
        <div className="grid lg:grid-cols-2 gap-8">
          <Card className="p-6">
            {contactDone ? (
              <div className="text-center py-10">
                <div className="h-14 w-14 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4"><CheckCircle2 className="h-7 w-7" /></div>
                <h3 className="text-lg font-semibold">Message received</h3>
                <p className="text-muted-foreground mt-1">Thank you for reaching out. Our team will get back to you soon.</p>
                <Button variant="outline" className="mt-5" onClick={() => setContactDone(false)}>Send another message</Button>
              </div>
            ) : (
              <form onSubmit={sendContact} className="space-y-4">
                <FormField label="Name" required><Input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="Your name" /></FormField>
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="Phone Number"><Input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="01XXXXXXXXX" /></FormField>
                  <FormField label="Email (optional)"><Input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder="you@example.com" /></FormField>
                </div>
                <FormField label="Message" required><Textarea rows={5} value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} placeholder="Write your message…" /></FormField>
                <Button type="submit" disabled={contactSaving} className="bg-emerald-600 text-white hover:bg-emerald-700">
                  <Send className="h-4 w-4" /> {contactSaving ? "Sending…" : "Send Message"}
                </Button>
              </form>
            )}
          </Card>
          <Card className="p-6">
            <h3 className="font-semibold mb-4">{org.name || "Head Office"}</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {org.address && <li className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-0.5 shrink-0" /> <span>{org.address}</span></li>}
              {org.email && <li className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0" /> <span>{org.email}</span></li>}
              {org.phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0" /> <span>{org.phone}</span></li>}
              {(org.hotline || org.whatsapp) && <li className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0" /> <span>Hotline: {org.hotline || org.whatsapp}</span></li>}
            </ul>
            {wa && (
              <a
                href={`https://wa.me/${wa}`}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            )}
          </Card>
        </div>
      </Section>
    );
  }

  if (section.type === "faq") {
    return (
      <Section title={section.title || "Frequently Asked Questions"} subtitle={section.subtitle}>
        {section.body && <p className="text-muted-foreground mb-6 w-full max-w-none">{section.body}</p>}
        <FaqAccordion items={section.items} />
      </Section>
    );
  }

  // Unknown / extensible block types fall back to a simple text render so new
  // CMS types never break the page.
  if (!section.title && !section.body) return null;
  return (
    <Section title={section.title} subtitle={section.subtitle}>
      {section.body && <div className="text-muted-foreground whitespace-pre-line w-full max-w-none">{section.body}</div>}
    </Section>
  );
}
