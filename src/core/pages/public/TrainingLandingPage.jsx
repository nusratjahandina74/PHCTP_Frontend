import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BookOpen, Award, Clock, Users, Quote, ShieldCheck, Search, ClipboardList, Printer,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Modal, StatusBadge, useToast } from "../../components/common.jsx";
import { AdmitSlipPrint } from "../../components/PrintCards.jsx";
import { Section, CmsSection, HeroSlider, Reveal, CountUp, HoverLift, HomeSkeleton } from "./HomePage.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { useLang } from "../../context/LanguageContext.jsx";

// ---------------------------------------------------------------------------
// PHCTP landing page — /site/training.
// "PHCTP — Primary Health Care And Vocational Training Project".
// The hero, every section (About PHCTP, trades, batch schedules, CTA…) and the
// live course catalogue are driven by the CMS page "training" plus the training
// API, so the Super Admin edits everything from the Website CMS — zero
// hard-coding. Sections render in the exact order defined in the CMS.
// ---------------------------------------------------------------------------

const DEFAULT_HERO = {
  heading: "PHCTP — Primary Health Care And Vocational Training Project",
  subheading:
    "Hands-on vocational training in computer, electrical, tailoring, parlour, block & batik and more — with recognised certification and employment linkage.",
};

export default function TrainingLandingPage() {
  const { money, org } = useOrgConfig();
  const { t } = useLang();
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timedOut, setTimedOut] = useState(false);
  const [certNo, setCertNo] = useState("");
  const [trackValue, setTrackValue] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackMsg, setTrackMsg] = useState("");
  const [trackResult, setTrackResult] = useState(null);
  const [slipOpen, setSlipOpen] = useState(false);

  // 3-second cold-start guard: show the shimmer skeleton only briefly, then
  // render the full landing page with default content and hydrate with live CMS
  // data as soon as the (possibly cold-starting) backend responds.
  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), 3000);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([
      pub.get("/pages/training").catch(() => ({ data: {} })),
      pub.get("/courses").catch(() => ({ data: { items: [] } })),
      pub.get("/stories").catch(() => ({ data: { items: [] } })),
      pub.get("/projects").catch(() => ({ data: { items: [] } })),
    ])
      .then(([page, courses, stories, projects]) => {
        if (!alive) return;
        setData({
          page: page.data?.page || null,
          courses: courses.data?.items || [],
          stories: stories.data?.items || [],
          project: (projects.data?.items || []).find((p) => p.key === "training") || null,
        });
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  const sections = useMemo(
    () => [...(data?.page?.sections || [])].filter((s) => s.isActive !== false).sort((a, b) => (a.order || 0) - (b.order || 0)),
    [data],
  );

  if (loading && !timedOut) return <HomeSkeleton />;

  const hero = data?.page?.hero || {};
  const courses = data?.courses || [];
  const stories = (data?.stories || []).filter((s) => !s.projectKey || s.projectKey === "training");
  const hasCoursesSection = sections.some((s) => s.type === "courses");
  const contentSections = sections.filter((s) => s.type !== "cta");
  const ctaSections = sections.filter((s) => s.type === "cta");

  // Hero slides: prefer the CMS slider, else fall back to the single hero
  // fields so the banner always renders with a working admission CTA.
  const cmsSlides = (hero.slides || []).filter((s) => s && (s.image || s.heading || s.subheading));
  const slides = cmsSlides.length
    ? cmsSlides
    : [{
        image: hero.image,
        heading: hero.heading || data?.page?.title || DEFAULT_HERO.heading,
        subheading: hero.subheading || data?.project?.description || DEFAULT_HERO.subheading,
        ctaLabel: hero.ctaLabel || "Apply Online",
        ctaLink: hero.ctaLink || "/site/admission",
      }];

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
      const { data } = await pub.get("/applications/track", { params: { formNo: value, phone: value } });
      if (data?.item) setTrackResult(data.item);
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

  return (
    <div>
      {/* Hero — animated CMS-driven slider (auto-rotating, cross-fade). */}
      <HeroSlider slides={slides} org={org} page={data?.page} t={t} />

      {/* Animated stat strip */}
      <section className="border-b bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-10">
          <Reveal>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                { icon: BookOpen, label: "Courses offered", value: courses.length, count: true },
                { icon: Clock, label: "Avg. duration", value: avgDuration(courses) },
                { icon: Users, label: "Practical training", value: "Hands-on" },
                { icon: Award, label: "Recognised certificate", value: "Yes" },
              ].map((s) => (
                <motion.div key={s.label} whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>
                  <Card className="p-5">
                    <s.icon className="h-6 w-6 mb-2 text-emerald-600 dark:text-emerald-400" />
                    <div className="text-2xl font-extrabold">
                      {s.count ? <CountUp value={s.value} /> : s.value}
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">{s.label}</div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Certificate verification bar — jump straight to a verified record. */}
      <Reveal>
        <section className="bg-emerald-50 dark:bg-emerald-950/30 border-y border-emerald-200 dark:border-emerald-900">
          <div className="mx-auto max-w-7xl px-4 py-6">
            <form onSubmit={submitCert} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold text-sm">Verify a certificate</div>
                  <div className="text-xs text-muted-foreground">Enter the certificate or token number to confirm it is genuine.</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Input value={certNo} onChange={(e) => setCertNo(e.target.value)} placeholder="Certificate / token number" className="sm:w-72" />
                <Button type="submit" className="bg-emerald-600 text-white hover:bg-emerald-700 shrink-0">Verify</Button>
              </div>
            </form>
          </div>
        </section>
      </Reveal>

      {/* Track admission status — look up an application by Form No. or phone. */}
      <Reveal>
        <section className="border-b bg-muted/40">
          <div className="mx-auto max-w-7xl px-4 py-10">
            <Card className="p-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">Track Admission Status</h2>
                  <p className="text-sm text-muted-foreground">Enter your Form No. or the phone number you applied with.</p>
                </div>
              </div>

              <form onSubmit={submitTrack} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <Input
                  value={trackValue}
                  onChange={(e) => setTrackValue(e.target.value)}
                  placeholder="Form No. or phone number"
                  className="sm:max-w-sm"
                />
                <Button type="submit" disabled={tracking} className="bg-emerald-600 text-white hover:bg-emerald-700 shrink-0">
                  <Search className="h-4 w-4" /> {tracking ? "Tracking…" : "Track"}
                </Button>
              </form>

              {trackMsg && <p className="mt-3 text-sm text-muted-foreground">{trackMsg}</p>}

              {trackResult && (
                <div className="mt-5 rounded-lg border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold">{trackResult.name || "—"}</div>
                      <div className="text-sm text-muted-foreground">{trackResult.courseTitle || "—"}</div>
                    </div>
                    <StatusBadge status={trackStatus(trackResult.status)} />
                  </div>

                  <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                    <div><span className="text-muted-foreground">Form No: </span>{trackResult.formNo || "—"}</div>
                    <div><span className="text-muted-foreground">Batch No: </span>{trackResult.batchNo || "—"}</div>
                    <div><span className="text-muted-foreground">Submitted: </span>{trackResult.createdAt ? new Date(trackResult.createdAt).toLocaleDateString("en-GB") : "—"}</div>
                  </div>

                  {trackResult.handledNote && (
                    <p className="mt-3 rounded-md bg-muted px-3 py-2 text-sm">{trackResult.handledNote}</p>
                  )}

                  <div className="mt-4">
                    <Button variant="outline" onClick={() => setSlipOpen(true)}>
                      <Printer className="h-4 w-4" /> Print Admit Slip
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </div>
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

      {/* Editable CMS blocks in order: About PHCTP, live Courses, trades, batch
          schedules, etc. The "courses" block renders the live catalogue. */}
      {contentSections.map((s) => (
        <Reveal key={s.key || s.title}>
          <CmsSection section={s} courses={courses} money={money} />
        </Reveal>
      ))}

      {/* Fallback course catalogue when the CMS has no "courses" block yet. */}
      {!hasCoursesSection && (
        <Reveal>
          <CmsSection
            section={{ key: "courses-fallback", type: "courses", title: "Our Courses", subtitle: "Choose a trade, learn by doing" }}
            courses={courses}
            money={money}
          />
        </Reveal>
      )}

      {/* Success stories — live from the training project */}
      {stories.length > 0 && (
        <Reveal>
          <Section title="Success Stories" subtitle="Real graduates, real jobs" muted>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {stories.slice(0, 6).map((s) => (
                <HoverLift key={s._id} className="h-full">
                  <Card className="p-5 h-full">
                    <Quote className="h-5 w-5 text-emerald-700/60 dark:text-emerald-400/60 mb-2" />
                    <p className="text-sm text-muted-foreground">{s.story}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <Award className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                      <span className="text-sm font-medium">{s.personName || s.title}</span>
                    </div>
                  </Card>
                </HoverLift>
              ))}
            </div>
          </Section>
        </Reveal>
      )}

      {/* Closing call-to-action — CMS-managed, with a safe default. */}
      {(ctaSections.length > 0 ? ctaSections : [DEFAULT_CTA]).map((s) => (
        <Reveal key={s.key || s.title}>
          <CmsSection section={s} />
        </Reveal>
      ))}
    </div>
  );
}

const DEFAULT_CTA = {
  key: "cta-fallback",
  type: "cta",
  title: "Start a skill, start a career",
  subtitle: "Applications are open",
  body: "Join the next batch and earn a recognised certificate — or verify a certificate you have already earned.",
  items: [
    { title: "Apply Online", link: "/site/apply?type=training-enrollment&project=training" },
    { title: "Verify Certificate", link: "/site/verify" },
  ],
};

function avgDuration(courses) {
  const months = courses.map((c) => Number(c.durationMonths)).filter((n) => n > 0);
  if (!months.length) return "—";
  const avg = Math.round(months.reduce((a, b) => a + b, 0) / months.length);
  return `${avg} mo`;
}
