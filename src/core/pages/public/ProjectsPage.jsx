import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  GraduationCap, Briefcase, Stethoscope, ArrowRight, ArrowLeft, BookOpen, Stethoscope as DoctorIcon, Heart, CheckCircle2,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Loading, EmptyState } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Dynamic programme page: /site/projects/:key (school | training | medical).
// Content (services, courses, doctors) is pulled live and filtered by the
// project key — no per-project hard-coding.
// ---------------------------------------------------------------------------

const META = {
  school: { icon: GraduationCap, label: "School Project", applyLabel: "Online Admission", applyType: "school-admission" },
  training: { icon: Briefcase, label: "Vocational Training", applyLabel: "Apply for a Course", applyType: "training-enrollment" },
  medical: { icon: Stethoscope, label: "Medical & Healthcare", applyLabel: "Book Appointment", applyType: "doctor-appointment" },
};

export default function ProjectsPage() {
  const { key } = useParams();
  const { money } = useOrgConfig();
  const meta = META[key] || { icon: Heart, label: key, applyLabel: "Apply Online", applyType: key };
  const Icon = meta.icon;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      pub.get("/services", { params: { project: key } }).catch(() => ({ data: { items: [] } })),
      key === "training" ? pub.get("/courses").catch(() => ({ data: { items: [] } })) : Promise.resolve({ data: { items: [] } }),
      key === "medical" ? pub.get("/doctors").catch(() => ({ data: { items: [] } })) : Promise.resolve({ data: { items: [] } }),
      pub.get("/projects").catch(() => ({ data: { items: [] } })),
    ]).then(([svc, crs, docs, projects]) => {
      setData({
        services: svc.data.items || [],
        courses: crs.data.items || [],
        doctors: docs.data.items || [],
        project: (projects.data.items || []).find((p) => p.key === key) || null,
      });
    }).finally(() => setLoading(false));
  }, [key]);

  if (loading) return <Loading label="Loading programme…" />;
  const { services = [], courses = [], doctors = [], project } = data || {};

  return (
    <div>
      <section className="bg-gradient-to-br from-emerald-800 via-teal-800 to-emerald-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <Link to="/site" className="inline-flex items-center gap-1 text-sm opacity-90 hover:opacity-100 mb-4">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-xl bg-white/15 flex items-center justify-center">
              <Icon className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">{project?.name || meta.label}</h1>
              {project?.description && <p className="opacity-90 mt-1">{project.description}</p>}
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="bg-white text-emerald-900 hover:bg-white/90">
              <Link to={`/site/apply?type=${meta.applyType}&project=${key}`}>{meta.applyLabel} <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button asChild variant="outline" className="bg-transparent border-white/40 text-white hover:bg-white/10">
              <Link to="/site/branches">Find a branch</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 space-y-12">
        <section>
          <h2 className="text-2xl font-bold mb-5">What this programme offers</h2>
          {services.length === 0 ? (
            <EmptyState title="Programme details coming soon" message="Service information for this programme has not been published yet." />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => (
                <Card key={s._id} className="p-5">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600 mb-3" />
                  <h3 className="font-semibold">{s.title}</h3>
                  {s.description && <p className="text-sm text-muted-foreground mt-1">{s.description}</p>}
                </Card>
              ))}
            </div>
          )}
        </section>

        {key === "training" && courses.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-2xl font-bold">Available Courses</h2>
              <Button asChild variant="outline"><Link to="/site/courses">All courses</Link></Button>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.slice(0, 6).map((c) => (
                <Link key={c._id} to={`/site/courses/${c._id}`}>
                  <Card className="p-5 h-full hover:shadow-md transition-shadow">
                    <BookOpen className="h-6 w-6 text-primary mb-3" />
                    <h3 className="font-semibold">{c.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{c.code}</p>
                    <div className="mt-3 flex items-center gap-2">
                      {c.durationMonths ? <Badge variant="secondary">{c.durationMonths} months</Badge> : null}
                      {c.level ? <Badge variant="outline" className="capitalize">{c.level}</Badge> : null}
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}

        {key === "medical" && doctors.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-2xl font-bold">Our Doctors</h2>
              <Button asChild variant="outline"><Link to="/site/doctors">All doctors</Link></Button>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {doctors.slice(0, 8).map((d) => (
                <Card key={d._id} className="p-5 text-center">
                  <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
                    <DoctorIcon className="h-7 w-7" />
                  </div>
                  <h3 className="font-semibold">{d.name}</h3>
                  <p className="text-sm text-muted-foreground">{d.specialization}</p>
                  {d.consultationFee ? <p className="mt-2 text-sm font-medium text-primary">{money(d.consultationFee)}</p> : null}
                </Card>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
