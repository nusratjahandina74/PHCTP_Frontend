import { BookOpen, CalendarDays, Users, Award, Wallet } from "lucide-react";
import ProjectAdminOverview from "../../components/ProjectAdminOverview.jsx";

// Project-Level Super Admin overview for the PHCTP Training project — the
// Training analogue of the School module's master panel. Manages every branch
// running the training programme in one place.
const MANAGE_LINKS = [
  { to: "/training/courses", label: "Courses", icon: BookOpen },
  { to: "/training/batches", label: "Batches & Schedule", icon: CalendarDays },
  { to: "/training/trainees", label: "Trainees", icon: Users },
  { to: "/training/certificates", label: "Certificates", icon: Award },
  { to: "/training/fees", label: "Fee Collection", icon: Wallet },
];

export default function TrainingOverviewPage() {
  return (
    <ProjectAdminOverview
      project="training"
      accent="text-emerald-600"
      title="PHCTP Training — Project Super Admin"
      subtitle="Master overview across every branch running the vocational training programme"
      manageLinks={MANAGE_LINKS}
    />
  );
}
