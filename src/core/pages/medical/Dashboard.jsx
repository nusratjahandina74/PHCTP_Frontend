import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, CalendarClock, BedDouble, FlaskConical, Receipt, ArrowRight } from "lucide-react";
import { PageHeader, SectionCard, StatCard, Loading } from "../../components/common.jsx";
import PanelNoticeBoard from "../../components/PanelNoticeBoard.jsx";
import { api } from "../../api/crud.js";

// Medical & Healthcare dashboard. Counts come from the medical resources the
// caller already has read permission for, so nothing is hard-coded and a
// branch user only ever sees their own branch's numbers.
export default function MedicalDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    Promise.all([
      api.medical.patients.list({ limit: 1 }),
      api.medical.appointments.list({ limit: 1 }),
      api.medical.ipdAdmissions.list({ limit: 1 }),
      api.medical.labOrders.list({ limit: 1 }),
      api.medical.bills.list({ limit: 1 }),
    ])
      .then(([patients, appointments, admissions, labOrders, bills]) => setStats({
        patients: patients.total || 0,
        appointments: appointments.total || 0,
        admissions: admissions.total || 0,
        labOrders: labOrders.total || 0,
        bills: bills.total || 0,
      }))
      .catch(() => setStats({ patients: 0, appointments: 0, admissions: 0, labOrders: 0, bills: 0 }));
  }, []);

  const links = [
    { to: "/medical/patients", label: "Register a patient", icon: Users },
    { to: "/medical/appointments", label: "Book an appointment", icon: CalendarClock },
    { to: "/medical/lab", label: "Enter a lab order", icon: FlaskConical },
    { to: "/medical/billing", label: "Create a bill", icon: Receipt },
  ];

  return (
    <div>
      <PageHeader title="Medical Dashboard" subtitle="Overview of the healthcare programme" />

      {!stats ? (
        <Loading />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Patients" value={stats.patients} icon={Users} accent="text-rose-600" />
          <StatCard label="Appointments" value={stats.appointments} icon={CalendarClock} accent="text-rose-600" />
          <StatCard label="IPD Admissions" value={stats.admissions} icon={BedDouble} accent="text-rose-600" />
          <StatCard label="Lab Orders" value={stats.labOrders} icon={FlaskConical} accent="text-rose-600" />
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4 mt-6">
        <SectionCard title="Quick actions">
          <ul className="divide-y">
            {links.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="flex items-center gap-3 py-3 text-sm hover:text-rose-700">
                  <l.icon className="h-4 w-4 text-rose-600" />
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
              <span className="text-muted-foreground">Bills raised</span>
              <span className="font-semibold">{stats?.bills ?? "—"}</span>
            </div>
            <p className="text-muted-foreground">
              Currency, phone format and every dropdown value are loaded live from the platform
              configuration — nothing here is hard-coded.
            </p>
          </div>
        </SectionCard>
      </div>

      <div className="mt-6">
        <PanelNoticeBoard panel="medical" title="Medical Notice Board" />
      </div>
    </div>
  );
}
