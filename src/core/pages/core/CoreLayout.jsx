import { Outlet } from "react-router-dom";
import {
  LayoutDashboard, Building2, Users, ShieldCheck, Globe2, HeartHandshake, ClipboardList, Mail, Settings,
  School, GraduationCap, Stethoscope, ExternalLink,
} from "lucide-react";
import PortalLayout from "../../layouts/PortalLayout.jsx";
import { moduleUrl } from "../../api/crossApp.js";

// ---------------------------------------------------------------------------
// Super Admin / Branch Admin shell. Nests every /core/* page inside the shared
// PortalLayout with the core portal's GROUPED navigation:
//   Overview · Branches & Users · Website CMS · Finance & Donations · Projects.
//
// "Open module" hands off to each programme's OWN standalone app (School /
// PHCTP / PHCP) with a single sign-on token, so the Super Admin never logs in
// a second time.
// ---------------------------------------------------------------------------

const MODULES = [
  { key: "school", label: "School (GFMSC)" },
  { key: "training", label: "Training (PHCTP)" },
  { key: "medical", label: "Medical (PHCP)" },
];

export const CORE_NAV_GROUPS = [
  {
    label: "Overview",
    items: [{ to: "/core", label: "Dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    label: "Branches & Users",
    items: [
      { to: "/core/branches", label: "Branches", icon: Building2 },
      { to: "/core/schools", label: "Schools Management", icon: School },
      { to: "/core/users", label: "Users & Staff", icon: Users },
      { to: "/core/roles", label: "Roles & Permissions", icon: ShieldCheck },
    ],
  },
  {
    label: "Website CMS",
    items: [
      { to: "/core/cms?slug=home", label: "Main Website", icon: Globe2 },
      { to: "/core/cms?slug=training", label: "PHCTP Page", icon: Globe2 },
      { to: "/core/cms?slug=medical", label: "Primary Health Care", icon: Globe2 },
    ],
  },
  {
    label: "Finance & Donations",
    items: [
      { to: "/core/donations", label: "Donations", icon: HeartHandshake },
      { to: "/core/applications", label: "Applications", icon: ClipboardList },
      { to: "/core/messages", label: "Messages", icon: Mail },
    ],
  },
  {
    label: "Projects",
    items: [
      { to: "/dashboard/school-admin", label: "School", icon: School },
      { to: "/training", label: "PHCTP", icon: GraduationCap },
      { to: "/medical", label: "Medical", icon: Stethoscope },
    ],
  },
  {
    label: "Settings",
    items: [{ to: "/core/organization", label: "Organization", icon: Settings }],
  },
];

export default function CoreLayout() {
  return (
    <PortalLayout title="Super Admin" subtitle="GBSKS Enterprise Console" accent="emerald" navGroups={CORE_NAV_GROUPS}>
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Open module</span>
        {MODULES.map((m) => (
          <a
            key={m.key}
            href={moduleUrl[m.key]("/")}
            className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-sm font-medium hover:bg-accent"
          >
            <ExternalLink className="h-3.5 w-3.5" /> {m.label}
          </a>
        ))}
      </div>
      <Outlet />
    </PortalLayout>
  );
}
