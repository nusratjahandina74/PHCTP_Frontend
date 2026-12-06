import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BookOpen, Clock, GraduationCap, ArrowLeft, ArrowRight, CheckCircle2, Layers, Wallet,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Input } from "../../../components/ui/input";
import { Loading, EmptyState, Select } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Public course catalogue + detail. Courses (their durations, levels, modules
// and fee options) come entirely from the training project's Course collection
// via the public API.
// ---------------------------------------------------------------------------

const feeLabel = (fees, money) => {
  if (!fees) return null;
  const v = fees.total ?? fees.admission ?? fees.monthly ?? null;
  return v ? money(v) : null;
};

export function CoursesPage() {
  const { money } = useOrgConfig();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("");

  useEffect(() => {
    pub.get("/courses")
      .then(({ data }) => setCourses(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const levels = useMemo(() => [...new Set(courses.map((c) => c.level).filter(Boolean))], [courses]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return courses.filter((c) => {
      if (level && c.level !== level) return false;
      if (needle && !`${c.title} ${c.code} ${c.description || ""}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [courses, q, level]);

  if (loading) return <Loading label="Loading courses…" />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Vocational Courses</h1>
        <p className="text-muted-foreground mt-1">Market-driven skills training with recognised certification.</p>
      </div>

      <div className="flex flex-wrap gap-3 mb-8">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses…" className="w-full sm:w-72" />
        <Select value={level} onChange={(e) => setLevel(e.target.value)} className="w-full sm:w-48">
          <option value="">All levels</option>
          {levels.map((l) => <option key={l} value={l}>{l}</option>)}
        </Select>
        <Button asChild className="sm:ml-auto"><Link to="/site/apply?type=training-enrollment&project=training">Apply for a course</Link></Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No courses found" message="Try a different search term or clear the filter." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <Link key={c._id} to={`/site/courses/${c._id}`}>
              <Card className="p-5 h-full flex flex-col hover:shadow-md transition-shadow">
                <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="font-semibold">{c.title}</h3>
                <p className="text-xs text-muted-foreground">{c.code}</p>
                {c.description && <p className="text-sm text-muted-foreground mt-2 line-clamp-2 flex-1">{c.description}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {c.durationMonths ? <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" /> {c.durationMonths} mo</Badge> : null}
                  {c.level ? <Badge variant="outline" className="capitalize">{c.level}</Badge> : null}
                  {feeLabel(c.feeOptions, money) ? <span className="text-sm font-medium text-primary ml-auto">{feeLabel(c.feeOptions, money)}</span> : null}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function CourseDetailPage() {
  const { id } = useParams();
  const { money } = useOrgConfig();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    pub.get(`/courses/${id}`)
      .then(({ data }) => setCourse(data.item))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loading label="Loading course…" />;
  if (error || !course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold mb-2">Course not found</h1>
        <Button asChild variant="outline" className="mt-4"><Link to="/site/courses"><ArrowLeft className="h-4 w-4" /> All courses</Link></Button>
      </div>
    );
  }

  const fees = course.feeOptions || {};

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Link to="/site/courses" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="h-4 w-4" /> All courses
      </Link>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="h-12 w-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold">{course.title}</h1>
          <p className="text-muted-foreground mt-1">{course.code}</p>
          {course.description && <p className="mt-4 leading-relaxed text-muted-foreground whitespace-pre-line">{course.description}</p>}

          <div className="flex flex-wrap gap-2 mt-5">
            {course.level ? <Badge variant="secondary" className="capitalize">{course.level}</Badge> : null}
            {course.mode ? <Badge variant="outline" className="capitalize">{course.mode}</Badge> : null}
            {course.durationMonths ? <Badge variant="outline">{course.durationMonths} months</Badge> : null}
            {course.totalHours ? <Badge variant="outline">{course.totalHours} hrs</Badge> : null}
          </div>

          {Array.isArray(course.modules) && course.modules.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2"><Layers className="h-5 w-5" /> Course modules</h2>
              <div className="space-y-3">
                {course.modules.map((m, i) => (
                  <Card key={i} className="p-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="font-medium">{typeof m === "string" ? m : m.title}</div>
                        {typeof m !== "string" && m.description && <p className="text-sm text-muted-foreground mt-0.5">{m.description}</p>}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <Card className="p-5 sticky top-24">
            <h3 className="font-semibold flex items-center gap-2"><Wallet className="h-5 w-5 text-primary" /> Fees & enrolment</h3>
            <dl className="mt-4 space-y-2 text-sm">
              {fees.admission ? <Row label="Admission fee" value={money(fees.admission)} /> : null}
              {fees.monthly ? <Row label="Monthly fee" value={money(fees.monthly)} /> : null}
              {fees.total ? <Row label="Total fee" value={money(fees.total)} strong /> : null}
              {!fees.admission && !fees.monthly && !fees.total && <p className="text-muted-foreground">Contact the branch for the current fee structure.</p>}
            </dl>
            <Button asChild className="w-full mt-5">
              <Link to={`/site/apply?type=training-enrollment&project=training&course=${course._id}`}>
                Apply for this course <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full mt-2">
              <Link to="/site/branches">Find a training branch</Link>
            </Button>
            <div className="mt-4 pt-4 border-t flex items-center gap-2 text-xs text-muted-foreground">
              <GraduationCap className="h-4 w-4" /> Certificate issued on successful completion.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, strong }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={strong ? "font-semibold" : ""}>{value}</dd>
    </div>
  );
}
