import { Outlet } from "react-router-dom";
import {
  LayoutDashboard, ShieldCheck, BookOpen, CalendarDays, Users, ClipboardCheck, CalendarCheck,
  FileSpreadsheet, Wallet, Award, Building2, Globe2, Settings,
  User,
} from "lucide-react";
import PortalLayout from "../../layouts/PortalLayout.jsx";
import { getCoreUser } from "../../api/coreClient.js";

// ---------------------------------------------------------------------------
// Vocational Training portal shell. Nests every /training/* screen inside the
// shared PortalLayout with the training navigation.
//
// This standalone app is the PHCTP project's single unified Super Admin panel:
// the Project Super Admin (gbsksphctp@gmail.com) owns 100% of the project's
// creation/editing — branches, users & roles, the whole training programme and
// the PHCTP landing-page CMS — all from /training. There is no separate /core
// console here. The Administration + Website groups are shown to the project
// Super Admin / Training Admin only.
// ---------------------------------------------------------------------------

export const TRAINING_NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/training", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/training/overview", label: "Project Super Admin", icon: ShieldCheck },
    ],
  },
  {
    label: "Administration",
    adminOnly: true,
    items: [
      { to: "/training/branches", label: "Branches", icon: Building2 },
      { to: "/training/users", label: "Users & Staff", icon: Users },
    ],
  },
  {
    label: "Programme",
    items: [
      { to: "/training/courses", label: "Courses", icon: BookOpen },
      { to: "/training/batches", label: "Batches & Schedule", icon: CalendarDays },
      { to: "/training/trainees", label: "Trainees", icon: Users },
      { to: "/training/enrollments", label: "Admissions", icon: ClipboardCheck },
      { to: "/training/attendance", label: "Attendance", icon: CalendarCheck },
      { to: "/training/assessments", label: "Assessments", icon: FileSpreadsheet },
      { to: "/training/fees", label: "Fees & Payments", icon: Wallet },
      { to: "/training/certificates", label: "Certificates & QR", icon: Award },
    ],
  },
  {
    label: "PHCTP Website",
    adminOnly: true,
    items: [
      { to: "/training/cms?slug=training", label: "Landing Page CMS", icon: Globe2 },
      { to: "/training/organization", label: "Logo & Brand", icon: Settings },
    ],
  },
  {
    label: "Account",
    items: [{ to: "/training/profile", label: "My Profile", icon: User }],
  },
];

export default function TrainingLayout() {
  const user = getCoreUser();
  const role = String(user?.role || "").toLowerCase();
  const isSuper = Boolean(user?.isSuperAdmin) || role === "superadmin";
  const canManage = isSuper || role === "trainingadmin";

  const groups = TRAINING_NAV_GROUPS
    .filter((g) => !g.adminOnly || canManage)
    .map(({ adminOnly, ...g }) => g);

  return (
    <PortalLayout profilePath="/training/profile" title="Training" subtitle="PHCTP Project Super Admin" accent="emerald" navGroups={groups}>
      <Outlet />
    </PortalLayout>
  );
}
