import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  School as SchoolIcon, Building2, Users, GraduationCap, HeartHandshake, Wallet,
  RefreshCw, ExternalLink, Layers, BookOpen, ShieldCheck,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/badge";
import {
  PageHeader, SectionCard, StatCard, DataTable, Loading, EmptyState, Select, useToast,
} from "../../components/common.jsx";
import { api } from "../../api/crud.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { setAccessToken } from "../../../api/tokenStore.js";
import { getCoreUser } from "../../api/coreClient.js";

// ---------------------------------------------------------------------------
// Super Admin "Schools Management" — an in-console explorer over the EXISTING
// school database (the default mongoose connection). The owner can list every
// school, drill into one school's students / teachers / classes / fee summary,
// and hand off into the full legacy School module with one click (no second
// login — the backend exchanges the Super Admin session for a real school
// session). Nothing here modifies the school system; it only reads its data.
// ---------------------------------------------------------------------------

export default function SchoolsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { money } = useOrgConfig();
  const me = getCoreUser();
  const isSuper = Boolean(me?.isSuperAdmin) || String(me?.role).toLowerCase() === "superadmin";

  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [opening, setOpening] = useState(false);

  const load = () => {
    setLoading(true);
    api.schools
      .list()
      .then((res) => setList(res))
      .catch(() => setList(null))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const items = list?.items || [];
  const totals = list?.totals || {};
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (s) =>
        String(s.name || "").toLowerCase().includes(needle) ||
        String(s.code || "").toLowerCase().includes(needle) ||
        String(s.email || "").toLowerCase().includes(needle),
    );
  }, [items, q]);
  const selected = useMemo(() => items.find((s) => String(s._id) === schoolId) || null, [items, schoolId]);

  // Drill into the selected school (students / teachers / classes / fees).
  useEffect(() => {
    if (!schoolId) {
      setSummary(null);
      return;
    }
    setLoadingSummary(true);
    api.schools
      .summary(schoolId)
      .then((res) => setSummary(res))
      .catch(() => {
        setSummary(null);
        toast.error("Could not load school details.");
      })
      .finally(() => setLoadingSummary(false));
  }, [schoolId]);

  // One-click hand-off into the full legacy school module. The backend returns a
  // real school-side access token; we drop it into the school token store + the
  // UI hints, then route straight into /admin/dashboard. No second login.
  const openLegacy = async (id) => {
    const target = id || schoolId;
    if (!target) return;
    setOpening(true);
    try {
      const res = await api.schools.sso(target);
      if (res?.token) setAccessToken(res.token);
      if (res?.user) {
        localStorage.setItem("user", JSON.stringify(res.user));
        if (res.user.role) localStorage.setItem("role", res.user.role);
      }
      toast.success("Opening the School module…");
      navigate(res?.redirect || "/admin/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not open the school module.");
    } finally {
      setOpening(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: "School / Branch",
      render: (r) => (
        <div>
          <div className="font-medium flex items-center gap-2">
            {r.name}
            {!r.isActive && <Badge variant="secondary">Inactive</Badge>}
          </div>
          <div className="text-xs text-muted-foreground">{r.code || r.email || "—"}</div>
        </div>
      ),
    },
    { key: "students", header: "Students", render: (r) => Number(r.students || 0).toLocaleString() },
    { key: "teachers", header: "Teachers", render: (r) => Number(r.teachers || 0).toLocaleString() },
    { key: "guardians", header: "Guardians", render: (r) => Number(r.guardians || 0).toLocaleString() },
    {
      key: "admins",
      header: "School Admins",
      render: (r) => ((r.adminCount || 0) > 0 ? (
        <div className="text-xs">
          <div className="font-medium flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            {r.adminCount} admin{r.adminCount === 1 ? "" : "s"}
          </div>
          <div className="text-muted-foreground truncate max-w-[180px]" title={(r.adminEmails || []).join(", ")}>
            {(r.adminEmails || [])[0] || "—"}{(r.adminEmails || []).length > 1 ? ` +${r.adminEmails.length - 1}` : ""}
          </div>
        </div>
      ) : <span className="text-xs text-muted-foreground">No admin</span>),
    },
    { key: "plan", header: "Plan", render: (r) => <span className="capitalize text-xs rounded bg-muted px-1.5 py-0.5">{String(r.plan || "FREE").toLowerCase()}</span> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Button variant="outline" size="sm" onClick={() => setSchoolId(String(r._id))}>
            <Layers className="h-4 w-4" /> View data
          </Button>
          <Button size="sm" disabled={opening} onClick={() => openLegacy(String(r._id))}>
            <ExternalLink className="h-4 w-4" /> Open module
          </Button>
        </div>
      ),
    },
  ];

  const studentColumns = [
    { key: "name", header: "Student", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "studentId", header: "ID", render: (r) => r.studentId || "—" },
    { key: "className", header: "Class", render: (r) => [r.className, r.section].filter(Boolean).join(" · ") || "—" },
    { key: "roll", header: "Roll", render: (r) => r.roll || "—" },
    { key: "guardianPhone", header: "Guardian phone", render: (r) => r.guardianPhone || "—" },
    { key: "status", header: "Status", render: (r) => <Badge variant={r.isSuspended ? "destructive" : "success"}>{r.isSuspended ? "Suspended" : "Active"}</Badge> },
  ];

  const teacherColumns = [
    { key: "name", header: "Teacher", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "subject", header: "Subject", render: (r) => r.subject || "—" },
    { key: "email", header: "Email", render: (r) => r.email || "—" },
    { key: "phone", header: "Phone", render: (r) => r.phone || "—" },
    { key: "status", header: "Status", render: (r) => <Badge variant={r.isActive ? "success" : "secondary"}>{r.isActive ? "Active" : "Inactive"}</Badge> },
  ];

  const adminColumns = [
    { key: "name", header: "School Admin", render: (r) => <span className="font-medium flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />{r.name}</span> },
    { key: "email", header: "Email", render: (r) => r.email || "—" },
    { key: "phone", header: "Phone", render: (r) => r.phone || "—" },
    { key: "status", header: "Status", render: (r) => <Badge variant={r.isActive ? "success" : "secondary"}>{r.isActive ? "Active" : "Inactive"}</Badge> },
  ];

  const classColumns = [
    { key: "className", header: "Class", render: (r) => <span className="font-medium">{r.className}</span> },
    { key: "students", header: "Students", render: (r) => Number(r.students || 0).toLocaleString() },
  ];

  if (loading) return <Loading label="Loading schools…" />;

  return (
    <div>
      <PageHeader
        title="Schools Management"
        subtitle="Every school from the School database — inspect its data and open the full school module without a second login"
        actions={<Button variant="outline" onClick={load}><RefreshCw className="h-4 w-4" /> Refresh</Button>}
      />

      {/* Cross-school totals */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
        <StatCard label="Total Schools" value={Number(totals.schools || 0).toLocaleString()} icon={Building2} accent="text-sky-600" hint="From the school database" />
        <StatCard label="Total Students" value={Number(totals.students || 0).toLocaleString()} icon={GraduationCap} accent="text-amber-600" hint="Across all schools" />
        <StatCard label="Total Teachers" value={Number(totals.teachers || 0).toLocaleString()} icon={Users} accent="text-emerald-600" hint="Across all schools" />
        <StatCard label="Total Guardians" value={Number(totals.guardians || 0).toLocaleString()} icon={HeartHandshake} accent="text-rose-600" hint="Across all schools" />
        <StatCard label="Total Admins" value={Number(totals.admins || 0).toLocaleString()} icon={ShieldCheck} accent="text-indigo-600" hint="School Admin accounts" />
      </div>

      <SectionCard
        title="All Schools & Branches"
        description="Select a school to see its students, teachers, classes and fee summary"
        actions={
          <Select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="w-full sm:w-64">
            <option value="">Select a school…</option>
            {items.map((s) => <option key={s._id} value={String(s._id)}>{s.name}</option>)}
          </Select>
        }
        bodyClassName="p-0"
      >
        <div className="p-4 border-b">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter schools by name, code or email…"
            className="flex h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>
        <div className="p-4">
          <DataTable
            columns={columns}
            rows={filtered}
            pageSize={10}
            empty={<EmptyState icon={SchoolIcon} title="No schools yet" message="Schools created in the School Management System will appear here." />}
          />
        </div>
      </SectionCard>

      {/* Per-school drill-down */}
      {schoolId && (
        <div className="mt-6">
          {loadingSummary ? (
            <Loading label="Loading school data…" />
          ) : !summary ? (
            <EmptyState icon={SchoolIcon} title="No data for this school" />
          ) : (
            <div className="space-y-6">
              <SectionCard
                title={summary.school?.name}
                description={[summary.school?.code, summary.school?.address, summary.school?.phone].filter(Boolean).join(" · ")}
                actions={
                  <Button size="sm" disabled={opening} onClick={() => openLegacy(summary.school?._id)}>
                    <ExternalLink className="h-4 w-4" /> Open legacy School module
                  </Button>
                }
              >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                  <StatCard label="Students" value={Number(summary.totals?.students || 0).toLocaleString()} icon={GraduationCap} accent="text-amber-600" />
                  <StatCard label="Teachers" value={Number(summary.totals?.teachers || 0).toLocaleString()} icon={Users} accent="text-emerald-600" />
                  <StatCard label="Guardians" value={Number(summary.totals?.guardians || 0).toLocaleString()} icon={HeartHandshake} accent="text-rose-600" />
                  <StatCard label="Admins" value={Number(summary.totals?.admins || 0).toLocaleString()} icon={ShieldCheck} accent="text-indigo-600" />
                  <StatCard label="Fee Collected" value={money(summary.totals?.feeCollected || 0)} icon={Wallet} accent="text-emerald-600" hint={`${Number(summary.totals?.receipts || 0).toLocaleString()} receipts`} />
                  <StatCard label="Classes" value={Number((summary.classes || []).filter((c) => c.students > 0).length || 0).toLocaleString()} icon={BookOpen} accent="text-sky-600" hint="With enrolled students" />
                </div>
              </SectionCard>

              <SectionCard title="School Admins" description={`Administrator accounts of ${summary.school?.name || "this school"}`} bodyClassName="p-0">
                <div className="p-4">
                  <DataTable columns={adminColumns} rows={summary.admins || []} pageSize={10} empty={<EmptyState icon={ShieldCheck} title="No school admins" message="No administrator accounts are linked to this school yet." />} />
                </div>
              </SectionCard>

              <SectionCard title="Classes" description="Enrolled students per class" bodyClassName="p-0">
                <div className="p-4">
                  <DataTable columns={classColumns} rows={summary.classes || []} pageSize={10} />
                </div>
              </SectionCard>

              <SectionCard title="Students" description={`Up to 200 students of ${summary.school?.name || "this school"}`} bodyClassName="p-0">
                <div className="p-4">
                  <DataTable columns={studentColumns} rows={summary.students || []} pageSize={10} empty={<EmptyState icon={GraduationCap} title="No students" message="No students are enrolled in this school yet." />} />
                </div>
              </SectionCard>

              <SectionCard title="Teachers" description={`Up to 200 teachers of ${summary.school?.name || "this school"}`} bodyClassName="p-0">
                <div className="p-4">
                  <DataTable columns={teacherColumns} rows={summary.teachers || []} pageSize={10} empty={<EmptyState icon={Users} title="No teachers" message="No teachers are assigned to this school yet." />} />
                </div>
              </SectionCard>
            </div>
          )}
        </div>
      )}

      {!isSuper && (
        <p className="mt-6 text-xs text-muted-foreground">
          The one-click “Open module” hand-off is reserved for the Super Admin.
        </p>
      )}
    </div>
  );
}
