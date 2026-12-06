import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Building2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import {
  PageHeader, SectionCard, DataTable, Pagination, SearchBar, FormField, Modal,
  StatusBadge, Loading, Select, useToast,
} from "../../components/common.jsx";
import { api } from "../../api/crud.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Branch management (create / edit / deactivate). Which projects run from a
// branch is captured in enabledProjects — that is what the public branch
// locator and programme pages filter on.
// ---------------------------------------------------------------------------

const TRAINING_PROJECT = "training";
const empty = {
  code: "", name: "", type: "branch", division: "", district: "", upazila: "",
  address: "", phone: "", email: "", enabledProjects: [TRAINING_PROJECT], order: 0, isActive: true,
};

// The Head Office is a corporate office, never a PHCTP training branch. It is
// hidden from the table and every branch dropdown (and from the New/Edit form)
// so only real programme branches are ever visible or selectable.
const isTrainingBranch = (b) => {
  const t = String(b?.type || "").toLowerCase();
  const projects = b?.enabledProjects || [];
  return t !== "head-office" && t !== "head_office" && b?.code !== "HEAD" && projects.includes(TRAINING_PROJECT);
};

export default function BranchesPage() {
  const { phone: fmtPhone } = useOrgConfig();
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    // PHCTP-only console: show ONLY branches where the training programme is
    // enabled, so School-only and Medical-only branches never appear here.
    api.branches.list({ page, project: TRAINING_PROJECT, q: q || undefined })
      .then((res) => {
        setRows((res.items || []).filter(isTrainingBranch));
        setMeta({ page: res.page || 1, pages: res.pages || 1, total: res.total || 0 });
      })
      .catch(() => toast.error("Could not load branches."))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);

  const openCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (row) => {
    setEditing(row);
    const rawType = String(row.type || "").toLowerCase();
    setForm({
      code: row.code || "", name: row.name || "",
      type: rawType === "head-office" || rawType === "head_office" ? "branch" : (row.type || "branch"),
      division: row.division || "", district: row.district || "", upazila: row.upazila || "",
      address: row.address || "", phone: row.phone || "", email: row.email || "",
      // Locked to the training programme — the PHCTP console owns training only.
      enabledProjects: [TRAINING_PROJECT], order: row.order ?? 0, isActive: row.isActive !== false,
    });
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.code || !form.name) { toast.error("Code and name are required."); return; }
    setSaving(true);
    try {
      const payload = { ...form, enabledProjects: [TRAINING_PROJECT] };
      if (editing) { await api.branches.update(editing._id, payload); toast.success("Branch updated."); }
      else { await api.branches.create(payload); toast.success("Branch created."); }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the branch.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Deactivate branch "${row.name}"?`)) return;
    try { await api.branches.remove(row._id); toast.success("Branch deactivated."); load(); }
    catch { toast.error("Could not deactivate the branch."); }
  };

  const columns = [
    { key: "code", header: "Code", render: (r) => <span className="font-mono text-xs">{r.code}</span> },
    { key: "name", header: "Name", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "location", header: "Location", render: (r) => [r.upazila, r.district, r.division].filter(Boolean).join(", ") || "—" },
    { key: "phone", header: "Phone", render: (r) => (r.phone ? fmtPhone(r.phone) : "—") },
    {
      key: "enabledProjects", header: "Programmes",
      render: (r) => (r.enabledProjects || []).length
        ? <div className="flex flex-wrap gap-1">{r.enabledProjects.map((p) => <span key={p} className="text-[11px] rounded bg-muted px-1.5 py-0.5 capitalize">{p}</span>)}</div>
        : "—",
    },
    { key: "isActive", header: "Status", render: (r) => <StatusBadge status={r.isActive === false ? "inactive" : "active"} /> },
    {
      key: "actions", header: "", className: "text-right",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => remove(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Branches"
        subtitle="Manage GBSKS branches and the programmes that run from each"
        actions={<Button onClick={openCreate}><Plus className="h-4 w-4" /> New branch</Button>}
      />

      <SectionCard bodyClassName="p-0">
        <div className="p-4 border-b">
          <SearchBar value={q} onChange={setQ} placeholder="Search branches…" onSubmit={() => { setPage(1); load(); }} />
        </div>
        <div className="p-4">
          <DataTable columns={columns} rows={rows} loading={loading} />
          <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPage={setPage} />
        </div>
      </SectionCard>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit branch" : "New branch"}
        size="xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save branch"}</Button>
          </>
        }
      >
        <form onSubmit={save} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <FormField label="Code" required><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="DHK-01" /></FormField>
            <FormField label="Name" required className="sm:col-span-2"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Branch name" /></FormField>
          </div>
          <div className="grid sm:grid-cols-4 gap-4">
            <FormField label="Type">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="branch">Branch</option>
                <option value="sub-branch">Sub-branch</option>
              </Select>
            </FormField>
            <FormField label="Division"><Input value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} /></FormField>
            <FormField label="District"><Input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></FormField>
            <FormField label="Upazila"><Input value={form.upazila} onChange={(e) => setForm({ ...form, upazila: e.target.value })} /></FormField>
          </div>
          <FormField label="Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" /></FormField>
            <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          </div>
          <FormField label="Programme">
            <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
              <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-medium capitalize text-white">training</span>
              <span className="text-muted-foreground">This branch runs only the PHCTP Training programme.</span>
            </div>
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Display order"><Input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} /></FormField>
            <FormField label="Status">
              <Select value={form.isActive ? "true" : "false"} onChange={(e) => setForm({ ...form, isActive: e.target.value === "true" })}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </Select>
            </FormField>
          </div>
        </form>
      </Modal>
    </div>
  );
}
