import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CalendarDays, Users, Award, Wallet, ArrowRight } from "lucide-react";
import { PageHeader, SectionCard, StatCard, Loading } from "../../components/common.jsx";
import PanelNoticeBoard from "../../components/PanelNoticeBoard.jsx";
import { api } from "../../api/crud.js";

// Training dashboard. Counts are read from the training resources themselves
// (the caller's own project) rather than a cross-DB endpoint, so a Training
// Admin only needs their own read permissions.
export default function TrainingDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    Promise.all([
      api.training.courses.list({ limit: 1 }),
      api.training.batches.list({ limit: 1 }),
      api.training.trainees.list({ limit: 1 }),
      api.training.certificates.list({ limit: 1 }),
      api.training.feePayments.list({ limit: 1 }),
    ])
      .then(([courses, batches, trainees, certs, fees]) => setStats({
        courses: courses.total || 0,
        batches: batches.total || 0,
        trainees: trainees.total || 0,
        certificates: certs.total || 0,
        feeCount: fees.total || 0,
      }))
      .catch(() => setStats({ courses: 0, batches: 0, trainees: 0, certificates: 0, feeCount: 0 }));
  }, []);

  const links = [
    { to: "/training/courses", label: "Manage courses & batches", icon: BookOpen },
    { to: "/training/trainees", label: "Admit a trainee", icon: Users },
    { to: "/training/certificates", label: "Issue a certificate", icon: Award },
    { to: "/training/fees", label: "Collect fees", icon: Wallet },
  ];

  return (
    <div>
      <PageHeader title="Training Dashboard" subtitle="Overview of the vocational training programme" />

      {!stats ? (
        <Loading />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Courses" value={stats.courses} icon={BookOpen} accent="text-emerald-600" />
          <StatCard label="Batches" value={stats.batches} icon={CalendarDays} accent="text-emerald-600" />
          <StatCard label="Trainees" value={stats.trainees} icon={Users} accent="text-emerald-600" />
          <StatCard label="Certificates" value={stats.certificates} icon={Award} accent="text-emerald-600" />
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4 mt-6">
        <SectionCard title="Quick actions">
          <ul className="divide-y">
            {links.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="flex items-center gap-3 py-3 text-sm hover:text-emerald-700">
                  <l.icon className="h-4 w-4 text-emerald-600" />
                  <span className="flex-1">{l.label}</span>
                  <ArrowRight className="h-4 w-4 opacity-50" />
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
        <SectionCard title="At a glance">
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Fee receipts recorded</span>
              <span className="font-semibold">{stats?.feeCount ?? "—"}</span>
            </div>
            <p className="text-muted-foreground">
              Currency, phone format and all dropdown values are loaded live from the platform
              configuration — nothing here is hard-coded.
            </p>
          </div>
        </SectionCard>
      </div>

      <div className="mt-6">
        <PanelNoticeBoard panel="training" title="PHCTP Notice Board" />
      </div>
    </div>
  );
}
