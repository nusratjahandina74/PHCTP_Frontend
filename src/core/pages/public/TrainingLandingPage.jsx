import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen, ArrowRight, Award, Clock, Users, Quote, ShieldCheck,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Loading } from "../../components/common.jsx";
import { Section, CmsSection } from "./HomePage.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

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
  const { money } = useOrgConfig();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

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

  if (loading) return <Loading label="Loading training programme…" />;

  const hero = data?.page?.hero || {};
  const courses = data?.courses || [];
  const stories = (data?.stories || []).filter((s) => !s.projectKey || s.projectKey === "training");
  const hasCoursesSection = sections.some((s) => s.type === "courses");
  const contentSections = sections.filter((s) => s.type !== "cta");
  const ctaSections = sections.filter((s) => s.type === "cta");

  return (
    <div>
      {/* Hero */}
      <section
        className="relative bg-gradient-to-br from-emerald-800 via-teal-800 to-emerald-900 text-white"
        style={hero.image ? { backgroundImage: `url(${hero.image})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        {hero.image && <div className="absolute inset-0 bg-emerald-950/60" />}
        <div className="relative mx-auto max-w-7xl px-4 py-16 md:py-24 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <Badge className="bg-white/15 text-white border-0 mb-4">PHCTP Programme</Badge>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">
              {hero.heading || data?.page?.title || DEFAULT_HERO.heading}
            </h1>
            <p className="mt-4 text-base md:text-lg opacity-90 max-w-xl">
              {hero.subheading || data?.project?.description || DEFAULT_HERO.subheading}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-white text-emerald-900 hover:bg-white/90">
                <Link to={hero.ctaLink || "/site/apply?type=training-enrollment&project=training"}>
                  {hero.ctaLabel || "Apply Online"} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-transparent border-white/40 text-white hover:bg-white/10">
                <Link to="/site/verify"><ShieldCheck className="h-4 w-4" /> Verify Certificate</Link>
              </Button>
            </div>
          </div>
          <div className="hidden md:grid grid-cols-2 gap-4">
            {[
              { icon: BookOpen, label: "Courses offered", value: courses.length || "—" },
              { icon: Clock, label: "Avg. duration", value: avgDuration(courses) },
              { icon: Users, label: "Practical training", value: "Hands-on" },
              { icon: Award, label: "Recognised certificate", value: "Yes" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-white/10 backdrop-blur p-5 border border-white/15">
                <s.icon className="h-6 w-6 mb-2 opacity-90" />
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-sm opacity-85">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editable CMS blocks in order: About PHCTP, live Courses, trades, batch
          schedules, etc. The "courses" block renders the live catalogue. */}
      {contentSections.map((s) => (
        <CmsSection key={s.key || s.title} section={s} courses={courses} money={money} />
      ))}

      {/* Fallback course catalogue when the CMS has no "courses" block yet. */}
      {!hasCoursesSection && (
        <CmsSection
          section={{ key: "courses-fallback", type: "courses", title: "Our Courses", subtitle: "Choose a trade, learn by doing" }}
          courses={courses}
          money={money}
        />
      )}

      {/* Success stories — live from the training project */}
      {stories.length > 0 && (
        <Section title="Success Stories" subtitle="Real graduates, real jobs" muted>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {stories.slice(0, 6).map((s) => (
              <Card key={s._id} className="p-5">
                <Quote className="h-5 w-5 text-emerald-700/60 dark:text-emerald-400/60 mb-2" />
                <p className="text-sm text-muted-foreground">{s.story}</p>
                <div className="mt-3 flex items-center gap-2">
                  <Award className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span className="text-sm font-medium">{s.personName || s.title}</span>
                </div>
              </Card>
            ))}
          </div>
        </Section>
      )}

      {/* Closing call-to-action — CMS-managed, with a safe default. */}
      {(ctaSections.length > 0 ? ctaSections : [DEFAULT_CTA]).map((s) => (
        <CmsSection key={s.key || s.title} section={s} />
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
