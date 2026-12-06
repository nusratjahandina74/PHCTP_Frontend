import { Users, Stethoscope, CalendarClock, FlaskConical, Receipt } from "lucide-react";
import ProjectAdminOverview from "../../components/ProjectAdminOverview.jsx";

// Project-Level Super Admin overview for the Primary Health Care Medical
// project — the Medical analogue of the School module's master panel. Manages
// every branch running the healthcare programme in one place.
const MANAGE_LINKS = [
  { to: "/medical/patients", label: "Patients", icon: Users },
  { to: "/medical/doctors", label: "Doctors", icon: Stethoscope },
  { to: "/medical/appointments", label: "Appointments", icon: CalendarClock },
  { to: "/medical/lab", label: "Laboratory", icon: FlaskConical },
  { to: "/medical/billing", label: "Billing", icon: Receipt },
];

export default function MedicalOverviewPage() {
  return (
    <ProjectAdminOverview
      project="medical"
      accent="text-rose-600"
      title="Primary Health Care — Project Super Admin"
      subtitle="Master overview across every branch running the healthcare programme"
      manageLinks={MANAGE_LINKS}
    />
  );
}
