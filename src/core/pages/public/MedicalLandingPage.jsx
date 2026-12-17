import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Stethoscope, ArrowRight, ShieldCheck, Heart, FlaskConical, Building, Phone,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Section, CmsSection, HomeSkeleton } from "./HomePage.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Primary Health Care landing page — /site/medical.
// The hero, every section (Our healthcare mission, branch-wise services, doctor
// schedules, lab facilities, welfare discounts, CTA…) and the live doctor /
// welfare / branch data come from the CMS page "medical" plus the public API,
// so the Super Admin edits everything from the Website CMS — zero hard-coding.
// Sections render in the exact order defined in the CMS.
// ---------------------------------------------------------------------------

const DEFAULT_HERO = {
  heading: "Primary Health Care Project",
  subheading:
    "Affordable OPD & IPD care, diagnostics, pharmacy and welfare discount schemes — delivered with dignity across every branch.",
};

export default function MedicalLandingPage() {
  const { money, phone: fmtPhone } = useOrgConfig();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timedOut, setTimedOut] = useState(false);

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
      pub.get("/pages/medical").catch(() => ({ data: {} })),
      pub.get("/doctors").catch(() => ({ data: { items: [] } })),
      pub.get("/welfare-schemes").catch(() => ({ data: { items: [] } })),
      pub.get("/services", { params: { project: "medical" } }).catch(() => ({ data: { items: [] } })),
      pub.get("/branches", { params: { project: "medical" } }).catch(() => ({ data: { items: [] } })),
      pub.get("/projects").catch(() => ({ data: { items: [] } })),
    ])
      .then(([page, doctors, schemes, services, branches, projects]) => {
        if (!alive) return;
        setData({
          page: page.data?.page || null,
          doctors: doctors.data?.items || [],
          schemes: schemes.data?.items || [],
          services: services.data?.items || [],
          branches: branches.data?.items || [],
          project: (projects.data?.items || []).find((p) => p.key === "medical") || null,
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
  const doctors = data?.doctors || [];
  const schemes = data?.schemes || [];
  const services = data?.services || [];
  const branches = data?.branches || [];
  const hasDoctorsSection = sections.some((s) => s.type === "doctors");
  const contentSections = sections.filter((s) => s.type !== "cta");
  const ctaSections = sections.filter((s) => s.type === "cta");

  return (
    <div>
      {/* Hero */}
      <section
        className="relative bg-gradient-to-br from-rose-900 via-rose-800 to-teal-900 text-white"
        style={hero.image ? { backgroundImage: `url(${hero.image})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        {hero.image && <div className="absolute inset-0 bg-rose-950/60" />}
        <div className="relative mx-auto max-w-7xl px-4 py-16 md:py-24 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <Badge className="bg-white/15 text-white border-0 mb-4">Primary Health Care Project</Badge>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">
              {hero.heading || data?.page?.title || DEFAULT_HERO.heading}
            </h1>
            <p className="mt-4 text-base md:text-lg opacity-90 max-w-xl">
              {hero.subheading || data?.project?.description || DEFAULT_HERO.subheading}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-white text-rose-900 hover:bg-white/90">
                <Link to={hero.ctaLink || "/site/apply?type=doctor-appointment&project=medical"}>
                  {hero.ctaLabel || "Book Doctor Appointment"} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-transparent border-white/40 text-white hover:bg-white/10">
                <Link to="/site/verify"><ShieldCheck className="h-4 w-4" /> Verify Health Card</Link>
              </Button>
            </div>
          </div>
          <div className="hidden md:grid grid-cols-2 gap-4">
            {[
              { icon: Stethoscope, label: "Registered doctors", value: doctors.length || "—" },
              { icon: Building, label: "Service branches", value: branches.length || "—" },
              { icon: FlaskConical, label: "Lab & diagnostics", value: "On-site" },
              { icon: Heart, label: "Welfare support", value: schemes.length ? `${schemes.length} schemes` : "Yes" },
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

      {/* Editable CMS blocks in order: Our healthcare mission, branch-wise
          services, live Doctors, doctor schedules & lab facilities, welfare. */}
      {contentSections.map((s) => (
        <CmsSection key={s.key || s.title} section={s} services={services} courses={[]} doctors={doctors} money={money} />
      ))}

      {/* Fallback doctor directory when the CMS has no "doctors" block yet. */}
      {!hasDoctorsSection && (
        <CmsSection
          section={{ key: "doctors-fallback", type: "doctors", title: "Our Doctors", subtitle: "Consult qualified physicians" }}
          doctors={doctors}
          money={money}
        />
      )}

      {/* Welfare schemes — live */}
      {schemes.length > 0 && (
        <Section title="Welfare & Support Schemes" subtitle="Healthcare that no one is denied">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {schemes.map((w) => (
              <Card key={w._id} className="p-5">
                <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400 mb-3" />
                <h3 className="font-semibold">{w.name}</h3>
                {w.description && <p className="text-sm text-muted-foreground mt-1">{w.description}</p>}
                {w.percent ? <Badge variant="success" className="mt-3">{w.percent}% discount</Badge> : null}
              </Card>
            ))}
          </div>
        </Section>
      )}

      {/* Branch coverage — live */}
      {branches.length > 0 && (
        <Section title="Find us near you" subtitle="Branch-wise medical services" muted action={{ to: "/site/branches", label: "Branch locator" }}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {branches.slice(0, 8).map((b) => (
              <Card key={b._id} className="p-4">
                <Building className="h-5 w-5 text-rose-700 dark:text-rose-400 mb-2" />
                <h3 className="font-medium">{b.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{[b.upazila, b.district, b.division].filter(Boolean).join(", ")}</p>
                {b.phone && <p className="text-xs mt-2 flex items-center gap-1 text-muted-foreground"><Phone className="h-3 w-3" /> {fmtPhone(b.phone)}</p>}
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
  title: "Care when it matters most",
  subtitle: "Book a doctor or verify a health card",
  body: "Book an appointment online, or verify a digital health card instantly.",
  items: [
    { title: "Book Doctor Appointment", link: "/site/apply?type=doctor-appointment&project=medical" },
    { title: "Verify Health Card", link: "/site/verify" },
  ],
};
