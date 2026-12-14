import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, X, Globe, ChevronDown, User } from "lucide-react";
import { cn } from "../../lib/utils";
import ThemeToggle from "../../components/ThemeToggle";
import { getCoreUser } from "../api/coreClient.js";
import { coreLogout } from "../api/coreAuth.js";
import { useOrgConfig } from "../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Generic sidebar shell shared by the Core (Super Admin), Training and Medical
// portals. The portal supplies its own nav items, title and accent colour.
// ---------------------------------------------------------------------------

const ACCENTS = {
  indigo: "bg-indigo-600",
  emerald: "bg-emerald-600",
  rose: "bg-rose-600",
  sky: "bg-sky-600",
};

export default function PortalLayout({ title, subtitle, accent = "indigo", navItems = [], navGroups = [], profilePath = "/core/profile", children }) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { org } = useOrgConfig();
  const user = getCoreUser();
  const [, setUserTick] = useState(0);

  // Re-render the header / dropdown as soon as My Profile saves a new name.
  useEffect(() => {
    const refresh = () => setUserTick((n) => n + 1);
    window.addEventListener("core-user-updated", refresh);
    return () => window.removeEventListener("core-user-updated", refresh);
  }, []);

  const doLogout = () => {
    coreLogout();
    navigate("/login", { replace: true });
  };

  const accentClass = ACCENTS[accent] || ACCENTS.indigo;

  // Manual active detection so several items that share a path but differ by
  // query string (e.g. the three CMS page deep-links) highlight correctly.
  const isActive = (item) => {
    const [toPath, toQuery] = String(item.to).split("?");
    const pathMatch = item.end
      ? location.pathname === toPath
      : location.pathname === toPath || location.pathname.startsWith(`${toPath}/`);
    if (!pathMatch) return false;
    if (!toQuery) return true;
    const wanted = new URLSearchParams(toQuery);
    const current = new URLSearchParams(location.search);
    for (const [k, v] of wanted.entries()) if (current.get(k) !== v) return false;
    return true;
  };

  const renderItem = (item) => {
    const Icon = item.icon;
    const active = isActive(item);
    return (
      <Link
        key={item.to}
        to={item.to}
        onClick={() => setOpen(false)}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          active ? cn(accentClass, "text-white") : "text-muted-foreground hover:bg-accent hover:text-foreground",
        )}
      >
        {Icon ? <Icon className="h-4 w-4 shrink-0" /> : <span className="h-4 w-4" />}
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-muted/30 flex">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-card border-r flex flex-col transition-transform lg:translate-x-0 lg:static",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className={cn("h-16 flex items-center gap-2 px-4 text-white", accentClass)}>
          <div className="h-8 w-8 rounded-lg bg-white/20 flex items-center justify-center font-bold">
            {org.shortName?.slice(0, 2) || "GB"}
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold">{org.shortName || "GBSKS"}</div>
            <div className="text-[11px] opacity-90">{title}</div>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
          {navGroups.length > 0
            ? navGroups.map((group, gi) => (
                <div key={group.label || gi} className={gi > 0 ? "pt-3" : ""}>
                  {group.label && (
                    <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{group.label}</div>
                  )}
                  <div className="space-y-1">{group.items.map(renderItem)}</div>
                </div>
              ))
            : navItems.map(renderItem)}
        </nav>

        <div className="border-t p-3">
          <Link to="/site" className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
            <Globe className="h-3.5 w-3.5" /> Public website
          </Link>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b flex items-center gap-3 px-4 sticky top-0 z-20 shadow-sm dark:bg-slate-900 dark:border-slate-800">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-semibold truncate">{title}</h1>
            {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <div className="relative">
            <button
              onClick={() => setMenu((v) => !v)}
              className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm hover:bg-accent"
            >
              <span className="h-6 w-6 rounded-full bg-muted flex items-center justify-center text-xs font-bold">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </span>
              <span className="hidden sm:block max-w-[10rem] truncate">{user?.name || "User"}</span>
              <ChevronDown className="h-4 w-4 opacity-60" />
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                <div className="absolute right-0 mt-2 w-56 rounded-lg border bg-popover shadow-lg z-20 p-1">
                  <div className="px-3 py-2 border-b">
                    <div className="text-sm font-medium truncate">{user?.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
                    <div className="text-[11px] text-muted-foreground capitalize">
                      {user?.role} · {user?.project}
                    </div>
                  </div>
                  <Link
                    to={profilePath}
                    onClick={() => setMenu(false)}
                    className="w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-accent"
                  >
                    <User className="h-4 w-4" /> My Profile
                  </Link>
                  <button
                    onClick={doLogout}
                    className="w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              </>
            )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-6 md:py-8 overflow-x-hidden bg-muted/30">{children}</main>
      </div>
    </div>
  );
}
