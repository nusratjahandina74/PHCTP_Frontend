import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Users, RefreshCw, ArrowRight, Activity, Layers } from "lucide-react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  PageHeader, SectionCard, StatCard, DataTable, Loading, EmptyState, StatusBadge, Select, useToast,
} from "./common.jsx";
import { api } from "../api/crud.js";
import { useOrgConfig } from "../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Project-Level Super Admin overview — the Training & Medical analogue of the
// School module's master panel (/admin/dashboard). One fan-out across every
// branch of the project: per-branch metrics, the branch roster (staff) and the
// organisation-wide catalogue totals. A project admin (no branch) sees every
// branch; a branch user only ever sees their own branch (the backend pins the
// branch scope). The top-level GBSKS Super Admin still oversees all three.
// ---------------------------------------------------------------------------

const isMoneyKey = (key) => /collect|amount|fee|revenue|income|total/i.test(String(key));

export default function ProjectAdminOverview({
  project, accent = "text-emerald-600", title, subtitle, manageLinks = [],
}) {
  const toast = useToast();
  const { money, phone: fmtPhone } = useOrgConfig();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [branchId, setBranchId] = useState("");
  const [allBranches, setAllBranches] = useState([]);

  const fetchOverview = (params) =>
    (project === "medical" ? api.medical.overview(params) : api.training.overview(params));

  const load = (params = {}) => {
    setLoading(true);
    fetchOverview(params)
      .then((res) => {
        setData(res);
        if (!params.branchId) setAllBranches((res.branches || []).filter((b) => {
          const t = String(b.type || "").toLowerCase();
          return t !== "head-office" && t !== "head_office" && b.code !== "HEAD";
        }));
      })
      .catch(() => { setData(null); toast.error("Could not load the project overview."); })
      .finally(() => setLoading(false));
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load({}); }, [project]);

  const onBranch = (v) => { setBranchId(v); load(v ? { branchId: v } : {}); };

  const cell = (key, value) => (isMoneyKey(key) ? money(value || 0) : Number(value || 0).toLocaleString());

  if (loading && !data) return <Loading label="Loading project overview…" />;

  const totals = data?.totals || {};
  const metrics = data?.metrics || [];
  const globals = data?.globals || [];
  const branches = data?.branches || [];
  const staff = data?.staff || [];
  const staffLabel = data?.staffLabel || "Staff";

  const branchColumns = [
    {
      key: "name", header: "Branch",
      render: (r) => (
        <div>
          <div className="font-medium">{r.name}</div>
          <div className="text-xs text-muted-foreground">{r.code || r.division || "—"}</div>
        </div>
      ),
    },
    ...metrics.map((m) => ({ key: m.key, header: m.label, render: (r) => cell(m.key, r[m.key]) })),
    { key: "staff", header: staffLabel, render: (r) => Number(r.staff || 0).toLocaleString() },
    {
      key: "activity", header: "Activity",
      render: (r) => <Badge variant="secondary">{Number(r.activity || 0).toLocaleString()}</Badge>,
    },
  ];

  const staffColumns = [
    {
      key: "name", header: "Name",
      render: (r) => (
        <div>
          <div className="font-medium">{r.name}</div>
          <div className="text-xs text-muted-foreground">{r.subtitle || "—"}</div>
        </div>
      ),
    },
    { key: "email", header: "Email", render: (r) => r.email || "—" },
    { key: "phone", header: "Phone", render: (r) => (r.phone ? fmtPhone(r.phone) : "—") },
    { key: "branchName", header: "Branch", render: (r) => r.branchName || "—" },
    { key: "isActive", header: "Status", render: (r) => <StatusBadge status={r.isActive ? "active" : "inactive"} /> },
  ];

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={<Button variant="outline" onClick={() => load(branchId ? { branchId } : {})}><RefreshCw className="h-4 w-4" /> Refresh</Button>}
      />

      {!data ? (
        <EmptyState title="Overview unavailable" message="The project overview could not be loaded." />
      ) : (
        <>
          {/* Headline totals across every branch of this project */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard label="Branches" value={Number(totals.branches || 0).toLocaleString()} icon={Building2} accent={accent} hint={data.scope === "all-branches" ? "All branches" : "Your branch"} />
            <StatCard label={staffLabel} value={Number(totals.staff || 0).toLocaleString()} icon={Users} accent={accent} hint="Across branches" />
            {metrics.slice(0, 2).map((m) => (
              <StatCard key={m.key} label={m.label} value={cell(m.key, totals[m.key])} icon={Layers} accent={accent} hint="Project total" />
            ))}
          </div>

          {/* Per-branch breakdown — the multi-branch control surface */}
          <SectionCard
            title="Branches"
            description="Metrics, staff and activity for every branch running this project"
            actions={
              <Select value={branchId} onChange={(e) => onBranch(e.target.value)} className="w-full sm:w-56">
                <option value="">All branches</option>
                {allBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            }
            bodyClassName="p-4"
          >
            <DataTable
              columns={branchColumns}
              rows={branches}
              pageSize={10}
              empty={<EmptyState icon={Building2} title="No branches yet" message="Enable this project for a branch to see it here." />}
            />
          </SectionCard>

          {/* Catalogue totals (branch-less, organisation-wide) */}
          {globals.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-6">
              {globals.map((g) => (
                <div key={g.key} className="rounded-lg border bg-card p-4">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">{g.label}</div>
                  <div className="text-xl font-bold">{Number(g.value || 0).toLocaleString()}</div>
                </div>
              ))}
            </div>
          )}

          {/* Staff roster */}
          <div className="mt-6">
            <SectionCard title={staffLabel} description={`Roster across ${data.scope === "all-branches" ? "all branches" : "your branch"}`} bodyClassName="p-4">
              <DataTable
                columns={staffColumns}
                rows={staff}
                pageSize={10}
                empty={<EmptyState icon={Users} title={`No ${staffLabel.toLowerCase()} yet`} message="Staff records assigned to this project will appear here." />}
              />
            </SectionCard>
          </div>

          {/* Manage links into the project's own modules */}
          {manageLinks.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-6">
              {manageLinks.map((l) => (
                <Link key={l.to} to={l.to}>
                  <div className="rounded-lg border bg-card p-4 h-full hover:shadow-md transition-shadow flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <l.icon className={`h-4 w-4 ${accent}`} />
                    </div>
                    <span className="flex-1 text-sm font-medium">{l.label}</span>
                    <ArrowRight className="h-4 w-4 opacity-50" />
                  </div>
                </Link>
              ))}
            </div>
          )}

          <p className="mt-6 text-xs text-muted-foreground flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5" /> {data.project} project · {data.scope === "all-branches" ? "All branches" : "Branch scoped"}
          </p>
        </>
      )}
    </div>
  );
}
