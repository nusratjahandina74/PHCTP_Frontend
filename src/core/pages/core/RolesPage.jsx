import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Save, ShieldCheck, Star } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Badge } from "../../../components/ui/badge";
import {
  PageHeader, FormField, Modal, Loading, Select, Textarea, Pagination, EmptyState, useToast,
} from "../../components/common.jsx";
import { api } from "../../api/crud.js";

// ---------------------------------------------------------------------------
// RBAC editor. The permission catalogue and every role are READ FROM THE
// DATABASE (zero hard-coding) — the checkboxes are generated from whatever
// permission keys the backend exposes, grouped by module.
// ---------------------------------------------------------------------------

const emptyRole = { key: "", label: "", project: "core", description: "", permissions: [], isActive: true, order: 0 };

// The permission catalogue is grouped by module; each module belongs to exactly
// one project (its permissions carry a `project` key, or none for core). These
// tabs filter the grid so the editor never becomes one long scroll.
const MODULE_TABS = [
  { key: "all", label: "All" },
  { key: "core", label: "Core" },
  { key: "school", label: "School" },
  { key: "training", label: "PHCTP Training" },
  { key: "medical", label: "Medical" },
];
const groupProject = (g) => g.permissions?.[0]?.project || "core";
const GROUPS_PER_PAGE = 6;

export default function RolesPage() {
  const toast = useToast();
  const [roles, setRoles] = useState([]);
  const [grouped, setGrouped] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyRole);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState("all");
  const [groupPage, setGroupPage] = useState(1);

  const load = () => {
    setLoading(true);
    Promise.all([api.roles.list({ limit: 100 }), api.permissions.list()])
      .then(([r, p]) => {
        const items = r.items || [];
        setRoles(items);
        setGrouped(p.grouped || []);
        setSelected((cur) => items.find((x) => x._id === cur?._id) || items[0] || null);
      })
      .catch(() => toast.error("Could not load roles & permissions."))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  useEffect(() => {
    if (selected) setDraft({ ...selected, permissions: [...(selected.permissions || [])] });
  }, [selected]);

  const isAll = draft?.permissions?.includes("*");

  const toggle = (key) => {
    if (!draft || isAll) return;
    setDraft((d) => ({
      ...d,
      permissions: d.permissions.includes(key) ? d.permissions.filter((k) => k !== key) : [...d.permissions, key],
    }));
  };

  const toggleAll = () => setDraft((d) => ({ ...d, permissions: isAll ? [] : ["*"] }));

  const toggleModule = (module, keys) => {
    if (!draft || isAll) return;
    const hasAll = keys.every((k) => draft.permissions.includes(k));
    setDraft((d) => ({
      ...d,
      permissions: hasAll
        ? d.permissions.filter((k) => !keys.includes(k))
        : [...new Set([...d.permissions, ...keys])],
    }));
  };

  const saveRole = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      await api.roles.update(draft._id, {
        label: draft.label, project: draft.project, description: draft.description,
        permissions: draft.permissions, isActive: draft.isActive !== false, order: draft.order || 0,
      });
      toast.success("Role updated.");
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the role.");
    } finally {
      setSaving(false);
    }
  };

  const createRole = async () => {
    if (!form.key || !form.label) { toast.error("Role key and label are required."); return; }
    setSaving(true);
    try {
      await api.roles.create(form);
      toast.success("Role created.");
      setOpen(false);
      setForm(emptyRole);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create the role.");
    } finally {
      setSaving(false);
    }
  };

  const removeRole = async (role) => {
    if (role.isSystem) { toast.error("System roles cannot be deleted."); return; }
    if (!window.confirm(`Delete the role "${role.label}"?`)) return;
    try { await api.roles.remove(role._id); toast.success("Role deleted."); load(); }
    catch (err) { toast.error(err?.response?.data?.message || "Could not delete the role."); }
  };

  const totalKeys = useMemo(() => grouped.reduce((n, g) => n + g.permissions.length, 0), [grouped]);

  // Module filter + group pagination keep the permissions grid compact.
  const groupsForTab = useMemo(
    () => grouped.filter((g) => tab === "all" || groupProject(g) === tab),
    [grouped, tab],
  );
  const totalGroupPages = Math.max(1, Math.ceil(groupsForTab.length / GROUPS_PER_PAGE));
  const currentGroupPage = Math.min(groupPage, totalGroupPages);
  const visibleGroups = groupsForTab.slice((currentGroupPage - 1) * GROUPS_PER_PAGE, currentGroupPage * GROUPS_PER_PAGE);
  const tabCount = (key) => (key === "all" ? grouped.length : grouped.filter((g) => groupProject(g) === key).length);

  useEffect(() => { setGroupPage(1); }, [tab, selected?._id]);

  if (loading) return <Loading label="Loading roles & permissions…" />;

  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        subtitle={`${roles.length} roles · ${totalKeys} permissions`}
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New role</Button>}
      />

      <div className="grid lg:grid-cols-[20rem_1fr] gap-6">
        {/* Roles list */}
        <Card className="p-2 h-fit">
          {roles.map((r) => (
            <button
              key={r._id}
              onClick={() => setSelected(r)}
              className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors ${selected?._id === r._id ? "bg-indigo-600 text-white" : "hover:bg-accent"}`}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span className="font-medium truncate">{r.label}</span>
                {r.isSystem && <Star className={`h-3 w-3 ml-auto ${selected?._id === r._id ? "text-white/80" : "text-amber-500"}`} />}
              </div>
              <div className={`text-xs truncate pl-6 ${selected?._id === r._id ? "text-white/80" : "text-muted-foreground"}`}>
                {r.key} · {r.project}
              </div>
            </button>
          ))}
        </Card>

        {/* Editor */}
        {draft && (
          <Card className="p-0 overflow-visible">
            {/* Sticky toolbar — Save is always visible. Sits just below the
                PortalLayout header (h-16) so it pins to the viewport top. */}
            <div className="sticky top-16 z-10 flex items-center gap-3 rounded-t-xl border-b bg-card/95 backdrop-blur px-6 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold truncate">{draft.label}</h2>
                  {draft.isSystem && <Badge variant="warning">System role</Badge>}
                </div>
                <p className="text-xs text-muted-foreground truncate">{draft.description || "No description"}</p>
              </div>
              <div className="ml-auto flex items-center gap-2 shrink-0">
                {!draft.isSystem && <Button variant="ghost" size="icon" onClick={() => removeRole(draft)}><Trash2 className="h-4 w-4 text-destructive" /></Button>}
                <Button variant="outline" onClick={() => setSelected({ ...selected })}>Reset</Button>
                <Button onClick={saveRole} disabled={saving}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save Changes"}</Button>
              </div>
            </div>

            <div className="p-6">
            <div className="grid sm:grid-cols-3 gap-4 mb-6">
              <FormField label="Label"><Input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} /></FormField>
              <FormField label="Project">
                <Select value={draft.project} onChange={(e) => setDraft({ ...draft, project: e.target.value })}>
                  <option value="core">core</option>
                  <option value="school">school</option>
                  <option value="training">training</option>
                  <option value="medical">medical</option>
                </Select>
              </FormField>
              <FormField label="Status">
                <Select value={draft.isActive === false ? "false" : "true"} onChange={(e) => setDraft({ ...draft, isActive: e.target.value === "true" })}>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </Select>
              </FormField>
            </div>

            <div className="rounded-lg border p-4 mb-5 bg-muted/40">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={isAll} onChange={toggleAll} className="h-4 w-4" />
                <div>
                  <div className="font-medium text-sm">Grant all permissions (wildcard “*”)</div>
                  <div className="text-xs text-muted-foreground">Full access to every module, present and future.</div>
                </div>
              </label>
            </div>

            {/* Module filter tabs — keep the grid compact. */}
            <div className="flex flex-wrap items-center gap-1.5 mb-4">
              {MODULE_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    tab === t.key ? "bg-indigo-600 text-white" : "border hover:bg-accent"
                  }`}
                >
                  {t.label}
                  <span className={`rounded-full px-1.5 text-[10px] ${tab === t.key ? "bg-white/20" : "bg-muted text-muted-foreground"}`}>
                    {tabCount(t.key)}
                  </span>
                </button>
              ))}
            </div>

            <div className={`space-y-5 ${isAll ? "opacity-50 pointer-events-none" : ""}`}>
              {visibleGroups.length === 0 ? (
                <EmptyState title="No permission groups" message="This module has no permissions to configure." />
              ) : visibleGroups.map((group) => {
                const keys = group.permissions.map((p) => p.key);
                const allOn = keys.length > 0 && keys.every((k) => draft.permissions.includes(k));
                return (
                  <div key={group.module}>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold capitalize text-sm">{group.module}</h3>
                      <button type="button" className="text-xs text-indigo-600 hover:underline" onClick={() => toggleModule(group.module, keys)}>
                        {allOn ? "Clear all" : "Select all"}
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {group.permissions.map((p) => (
                        <label key={p.key} className="flex items-start gap-2 text-sm rounded-md border p-2 cursor-pointer hover:bg-accent">
                          <input type="checkbox" className="h-4 w-4 mt-0.5" checked={draft.permissions.includes(p.key)} onChange={() => toggle(p.key)} />
                          <span>
                            <span className="font-medium">{p.label}</span>
                            <span className="block text-xs text-muted-foreground font-mono">{p.key}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination page={currentGroupPage} pages={totalGroupPages} total={groupsForTab.length} onPage={setGroupPage} />
            </div>
          </Card>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New role"
        size="md"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={createRole} disabled={saving}>{saving ? "Creating…" : "Create role"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Key" required hint="Lowercase, no spaces (e.g. receptionist).">
              <Input value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value.toLowerCase().replace(/\s+/g, "") })} />
            </FormField>
            <FormField label="Label" required><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Receptionist" /></FormField>
          </div>
          <FormField label="Project">
            <Select value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
              <option value="core">core</option>
              <option value="school">school</option>
              <option value="training">training</option>
              <option value="medical">medical</option>
            </Select>
          </FormField>
          <FormField label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
          <p className="text-xs text-muted-foreground">After creating the role, select it in the list to assign its permissions.</p>
        </div>
      </Modal>
    </div>
  );
}
