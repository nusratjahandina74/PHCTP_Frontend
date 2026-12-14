import { Outlet } from "react-router-dom";
import {
  LayoutDashboard, ShieldCheck, Users, Stethoscope, CalendarClock, Activity, BedDouble,
  HeartPulse, FileText, FlaskConical, Pill, Receipt,
  User,
} from "lucide-react";
import PortalLayout from "../../layouts/PortalLayout.jsx";

// ---------------------------------------------------------------------------
// Medical & Healthcare portal shell. Nests every /medical/* screen inside the
// shared PortalLayout with the clinical navigation.
// ---------------------------------------------------------------------------

export const MEDICAL_NAV = [
  { to: "/medical", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/medical/overview", label: "Project Super Admin", icon: ShieldCheck },
  { to: "/medical/patients", label: "Patients & Cards", icon: Users },
  { to: "/medical/doctors", label: "Doctors", icon: Stethoscope },
  { to: "/medical/appointments", label: "Appointments", icon: CalendarClock },
  { to: "/medical/opd", label: "OPD Visits", icon: Activity },
  { to: "/medical/ipd", label: "IPD & Wards", icon: BedDouble },
  { to: "/medical/vitals", label: "Nurse Vitals", icon: HeartPulse },
  { to: "/medical/prescriptions", label: "Prescriptions", icon: FileText },
  { to: "/medical/lab", label: "Laboratory", icon: FlaskConical },
  { to: "/medical/pharmacy", label: "Pharmacy", icon: Pill },
  { to: "/medical/billing", label: "Billing", icon: Receipt },
  { to: "/medical/profile", label: "My Profile", icon: User },
];

export default function MedicalLayout() {
  return (
    <PortalLayout profilePath="/medical/profile" title="Medical" subtitle="Healthcare Portal" accent="rose" navItems={MEDICAL_NAV}>
      <Outlet />
    </PortalLayout>
  );
}
