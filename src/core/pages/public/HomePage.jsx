import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  GraduationCap, Briefcase, Stethoscope, Heart, ArrowRight, Building2, Award,
  BookOpen, CalendarDays, CalendarClock, Quote, Megaphone, Users, Send, MessageCircle, Images,
  MapPin, Phone, Mail, CheckCircle2, Newspaper, Target, Eye, Play,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Input } from "../../../components/ui/input";
import { Loading, FormField, Textarea, Modal, useToast } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { useLang } from "../../context/LanguageContext.jsx";

// ---------------------------------------------------------------------------
// GBSKS NGO landing page. Section order is fixed by design (top → bottom):
//   1. Hero (deep navy → emerald overlay, white text, two CTAs)
//   2. Live Impact Counter Bar (Total Branches / School Students / PHCTP
//      Trainees / Patients Served — live DB counts)
//   3. Three Core Programmes (School / PHCTP / Primary Health Care)
//   4. Notice Board & Recent News (2-column split)
//   5. Success Stories
//   6. Remaining CMS sections (mission text, closing CTA, …)
// Every word comes from GET /api/public/home (+ /news) — nothing is hard-coded.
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

// The three flagship programmes — each links to its own dedicated landing page.
const PROGRAMMES = [
  { key: "school", to: "/school", icon: GraduationCap, labelKey: "prog.school", descKey: "prog.school.desc" },
  { key: "training", to: "/site/training", icon: Briefcase, labelKey: "prog.training", descKey: "prog.training.desc" },
  { key: "medical", to: "/site/medical", icon: Stethoscope, labelKey: "prog.medical", descKey: "prog.medical.desc" },
];

export default function HomePage() {
  const { money, date } = useOrgConfig();
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [allNews, setAllNews] = useState([]);
  const [loading, setLoading] = useState(true);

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
  // already render the very same data.
  const sections = useMemo(
    () => [...(data?.page?.sections || [])]
      .filter((s) => s.isActive !== false && s.type !== "stats" && s.type !== "services")
      .sort((a, b) => (a.order || 0) - (b.order || 0)),
    [data],
  );

  if (loading) return <Loading label="Loading website…" />;
  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold mb-2">Website content unavailable</h1>
        <p className="text-muted-foreground">The public API could not be reached. Please try again shortly.</p>
      </div>
    );
  }

  const { organization: org = {}, page = {}, stats = {}, services = [], news = [], stories = [], impactCounters = [] } = data;
  const hero = page.hero || {};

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
      {/* 1. Hero — deep navy → emerald gradient overlay with crisp white text so
             it reads perfectly in BOTH light and dark mode. */}
      <section className="relative isolate overflow-hidden bg-slate-900 text-white">
        {hero.image && (
          <img src={hero.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/95 via-emerald-900/85 to-slate-900/90" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 md:py-28">
          <div className="max-w-3xl">
            <Badge className="bg-emerald-600 text-white border-0 mb-4">{org.tagline || "Non-profit • Bangladesh"}</Badge>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight text-white">
              {hero.heading || page.title || org.name}
            </h1>
            <p className="mt-4 text-base md:text-lg text-slate-200 max-w-2xl">
              {hero.subheading || org.about}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-emerald-600 text-white hover:bg-emerald-700">
                <a href="#programmes">
                  {t("home.heroCta1")} <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button asChild size="lg" className="bg-amber-500 text-slate-900 hover:bg-amber-400">
                <Link to="/site/donate">
                  <Heart className="h-4 w-4" /> {t("home.heroCta2")}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Impact Counter Bar — 100% CMS-controlled cards (add / edit /
             delete / reorder from Super Admin → Website CMS → Impact
             Counters). Each card is either a live DB count or a custom value. */}
      <section className="border-b bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {impactCards.map((c, i) => {
              const Icon = IMPACT_ICON[c.icon] || Building2;
              return (
                <Card key={c._id || c.label || i} className="p-5">
                  <Icon className={`h-6 w-6 mb-2 ${IMPACT_ACCENTS[i % IMPACT_ACCENTS.length]}`} />
                  <div className="text-3xl font-extrabold">
                    {(Number(c.value) || 0).toLocaleString()}
                    {c.suffix || ""}
                  </div>
                  <div className="text-sm text-muted-foreground mt-0.5">{c.label}</div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Three Core Programmes */}
      <section id="programmes" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <div className="text-center mb-8">
            <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{t("home.programmesSub")}</p>
            <h2 className="text-2xl md:text-3xl font-bold">{t("home.programmes")}</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {PROGRAMMES.map((p) => (
              <Card key={p.key} className="flex flex-col p-6 hover:shadow-md transition-shadow">
                <div className="h-12 w-12 rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-4">
                  <p.icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-lg">{t(p.labelKey)}</h3>
                <p className="text-sm text-muted-foreground mt-2 flex-1">{programmeDesc(p.key, p.descKey)}</p>
                <Button asChild className="mt-5 bg-emerald-600 text-white hover:bg-emerald-700">
                  <Link to={p.to}>{t("home.viewProject")} <ArrowRight className="h-4 w-4" /></Link>
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Notice Board & Recent News (2-column split) */}
      <section className="bg-muted/40 border-y">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <div className="grid lg:grid-cols-2 gap-10">
            {/* Live Notice Board */}
            <div>
              <div className="flex items-center gap-2 mb-5">
                <Megaphone className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-2xl font-bold">{t("home.noticeBoard")}</h2>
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

            {/* News & Events */}
            <div>
              <div className="flex items-center gap-2 mb-5">
                <CalendarDays className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-2xl font-bold">{t("home.newsEvents")}</h2>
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
          </div>
        </div>
      </section>

      {/* 5. Success Stories — CMS-authored community impact cards. */}
      <section>
        <div className="mx-auto max-w-7xl px-4 py-14">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold">{t("home.successStories")}</h2>
          </div>
          {stories.length === 0 ? (
            <Card className="p-6 text-sm text-muted-foreground text-center max-w-2xl mx-auto">{t("home.storiesEmpty")}</Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {stories.slice(0, 6).map((s) => (
                <Card key={s._id} className="p-6 flex flex-col">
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
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Remaining CMS sections (mission text, closing CTA, …) */}
      {sections.map((section) => (
        <CmsSection key={section.key || section.title} section={section} stats={stats} services={services} news={newsItems} org={org} money={money} date={date} />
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

export function Section({ title, subtitle, muted, action, children }) {
  return (
    <section className={muted ? "bg-muted/40 border-y" : ""}>
      <div className="mx-auto max-w-7xl px-4 py-14">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            {subtitle && <p className="text-sm font-medium text-primary">{subtitle}</p>}
            <h2 className="text-2xl font-bold">{title}</h2>
          </div>
          {action && <Button asChild variant="outline"><Link to={action.to}>{action.label} <ArrowRight className="h-4 w-4" /></Link></Button>}
        </div>
        {children}
      </div>
    </section>
  );
}

export function CmsSection({ section, stats = {}, services = [], org = {}, courses = [], doctors = [], news = [], money, date }) {
  // All hooks must run unconditionally at the top of the component, before the
  // per-type early returns below.
  const toast = useToast();
  const [openArticle, setOpenArticle] = useState(null);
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
        {section.body && <p className="text-muted-foreground mb-5 max-w-3xl">{section.body}</p>}
        {courses.length === 0 ? (
          <p className="text-muted-foreground">Courses will appear here once the training admin publishes them.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.slice(0, 9).map((c) => (
              <Card key={c._id} className="p-5 flex flex-col hover:shadow-md transition-shadow">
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
                  <Link to={`/site/apply?type=training-enrollment&project=training&courseId=${c._id}`}>
                    Apply for this course <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </Card>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section.type === "doctors") {
    return (
      <Section title={section.title} subtitle={section.subtitle} action={{ to: "/site/doctors", label: "All doctors" }}>
        {section.body && <p className="text-muted-foreground mb-5 max-w-3xl">{section.body}</p>}
        {doctors.length === 0 ? (
          <p className="text-muted-foreground">Doctors will appear here once published by the medical admin.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {doctors.slice(0, 8).map((d) => (
              <Card key={d._id} className="p-5 text-center flex flex-col">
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
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section.type === "text") {
    return (
      <Section title={section.title} subtitle={section.subtitle}>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-3 text-muted-foreground leading-relaxed whitespace-pre-line">{section.body}</div>
          {org.about && (
            <Card className="p-5 h-fit">
              <h4 className="font-semibold mb-2">{org.shortName || "GBSKS"}</h4>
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
        {section.body && <p className="text-muted-foreground mb-5 max-w-3xl">{section.body}</p>}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => {
            const Icon = PROJECT_ICON[it.icon] || Heart;
            const body = (
              <Card className="h-full p-5 hover:shadow-md transition-shadow">
                <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold">{it.title}</h3>
                {it.text && <p className="text-sm text-muted-foreground mt-1">{it.text}</p>}
                {it.label && <Badge variant="secondary" className="mt-3">{it.label}</Badge>}
              </Card>
            );
            return it.link ? <Link key={i} to={cmsLink(it.link)}>{body}</Link> : <div key={i}>{body}</div>;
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
            <h2 className="text-2xl font-bold">{section.title}</h2>
            {section.subtitle && <p className="opacity-90 mt-1">{section.subtitle}</p>}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {items.map((s, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl md:text-4xl font-extrabold">{Number(s.value || 0).toLocaleString()}</div>
                <div className="text-sm opacity-85 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "cta") {
    const buttons = section.items?.length ? section.items : [{ title: "Donate now", link: "/donate" }];
    return (
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center">
          <h2 className="text-2xl md:text-3xl font-bold">{section.title}</h2>
          {section.subtitle && <p className="opacity-80 mt-2">{section.subtitle}</p>}
          {section.body && <p className="opacity-70 mt-2 max-w-2xl mx-auto">{section.body}</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {buttons.map((b, i) => (
              <Button key={i} asChild size="lg" className={i === 0 ? "bg-amber-500 hover:bg-amber-400 text-slate-900" : "bg-emerald-600 hover:bg-emerald-700 text-white"}>
                <Link to={cmsLink(b.link, "/site/donate")}>{b.title}</Link>
              </Button>
            ))}
          </div>
        </div>
      </section>
    );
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
                <Card key={i} className="p-5">
                  <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3"><Icon className="h-6 w-6" /></div>
                  <h3 className="font-semibold">{it.title}</h3>
                  {it.text && <p className="text-sm text-muted-foreground mt-1">{it.text}</p>}
                </Card>
              );
            })}
          </div>
        )}
      </Section>
    );
  }

  // Photo & Video Gallery — responsive media grid matching the School gallery.
  if (section.type === "gallery") {
    const items = section.items || [];
    return (
      <Section title={section.title || "Gallery"} subtitle={section.subtitle}>
        {section.body && <p className="text-muted-foreground mb-5 max-w-3xl">{section.body}</p>}
        {items.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">Photos and videos will appear here once added from the CMS.</Card>
        ) : (
          <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((it, i) => {
              const isVideo = /youtu|vimeo|\.mp4|video|\/videos?\//i.test(String(it.link || ""));
              const inner = (
                <div className="group relative aspect-video overflow-hidden rounded-xl border bg-muted">
                  {it.image ? (
                    <img src={it.image} alt={it.title || ""} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-muted-foreground"><Images className="h-8 w-8" /></div>
                  )}
                  {isVideo && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition group-hover:bg-black/40">
                      <Play className="h-9 w-9 text-white" />
                    </div>
                  )}
                  {it.title && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                      <span className="text-xs font-medium text-white line-clamp-1">{it.title}</span>
                    </div>
                  )}
                </div>
              );
              return it.link
                ? <a key={i} href={it.link} target="_blank" rel="noreferrer">{inner}</a>
                : <div key={i}>{inner}</div>;
            })}
          </div>
        )}
      </Section>
    );
  }

  // Blog & News — cover, title, date, summary, and a full-article modal.
  if (section.type === "blog") {
    const articles = news || [];
    return (
      <Section title={section.title || "Blog & News"} subtitle={section.subtitle} action={{ to: "/site/news", label: "All news" }}>
        {section.body && <p className="text-muted-foreground mb-5 max-w-3xl">{section.body}</p>}
        {articles.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">Articles will appear here once published from the CMS.</Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.slice(0, 6).map((a) => (
              <Card key={a._id} className="flex flex-col overflow-hidden p-0 hover:shadow-md transition-shadow">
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
        {section.body && <p className="text-muted-foreground mb-5 max-w-3xl">{section.body}</p>}
        {items.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">Featured donors will appear here once added from the CMS.</Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((d, i) => (
              <Card key={i} className="p-6 flex flex-col">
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

  // Unknown / extensible block types fall back to a simple text render so new
  // CMS types never break the page.
  if (!section.title && !section.body) return null;
  return (
    <Section title={section.title} subtitle={section.subtitle}>
      {section.body && <div className="text-muted-foreground whitespace-pre-line max-w-3xl">{section.body}</div>}
    </Section>
  );
}
