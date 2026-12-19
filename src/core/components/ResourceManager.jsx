import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import {
  SectionCard, DataTable, Pagination, SearchBar, FormField, Modal,
  StatusBadge, Select, Textarea, EmptyState, useToast,
} from "./common.jsx";
import ImageUploader from "./ImageUploader.jsx";
import { toDateInput } from "../lib/format.js";
import { useOrgConfig } from "../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Config-driven CRUD screen. Every portal resource (course, batch, patient,
// doctor, medicine, …) is rendered from a declarative `fields` array, so a new
// resource needs config only — no bespoke list/form markup and no hard-coded
// endpoint (the caller passes the resource from the shared api registry).
//
// Field descriptor:
//   { name, label, type, required, col, render, tableLabel, hint, span,
//     options, load, optionLabel, optionValue, defaultValue, step, min, max,
//     placeholder, formOnly, readOnly }
//   type ∈ text | number | money | textarea | select | date | datetime | time
//         | boolean | ref | json | password | phone | image | fees | modules
//         | schedule
// ---------------------------------------------------------------------------

const asOptions = (options) =>
  (options || []).map((o) => (o && typeof o === "object" ? o : { value: o, label: String(o) }));

// --- API response helpers --------------------------------------------------
// The api layer may hand back the JSON body ({ success, items, page, … }) or a
// raw axios response ({ data: body }). Normalise both so rows always render.
const unwrapBody = (res) =>
  res && typeof res === "object" && !Array.isArray(res) && res.items === undefined && res.data !== undefined && !Array.isArray(res.data)
    ? res.data
    : res;
const listOf = (res) => {
  const b = unwrapBody(res);
  if (Array.isArray(b)) return b;
  if (Array.isArray(b?.items)) return b.items;
  if (Array.isArray(b?.data)) return b.data;
  if (Array.isArray(b?.data?.items)) return b.data.items;
  return [];
};
// The backend answers 200 + { success:false, message } for soft failures (for
// example PROJECT_DB_UNAVAILABLE). Treat those as errors instead of success.
const softFailure = (res) => {
  const b = unwrapBody(res);
  return b && typeof b === "object" && b.success === false ? (b.message || "The server rejected this request.") : null;
};

const pickRefId = (v) => (v && typeof v === "object" ? v._id ?? v.id ?? "" : v ?? "");

// --- Complex field helpers (no JSON typing for the user) -------------------

// Fee structure: a single Admission amount + a single Monthly/Course amount,
// while transparently preserving any other fee options already on the record.
const readFees = (feeOptions) => {
  const arr = Array.isArray(feeOptions) ? feeOptions : [];
  const admission = arr.find((f) => /admission/i.test(String(f?.label || "")));
  const monthly = arr.find((f) => /month|course fee/i.test(String(f?.label || "")));
  return {
    admission: admission?.amount ?? "",
    monthly: monthly?.amount ?? "",
    extra: arr.filter((f) => f !== admission && f !== monthly),
  };
};
const writeFees = (v) => {
  const out = [];
  if (v?.admission !== "" && v?.admission !== null && v?.admission !== undefined) {
    out.push({ label: "Admission Fee", amount: Number(v.admission), frequency: "one-time" });
  }
  if (v?.monthly !== "" && v?.monthly !== null && v?.monthly !== undefined) {
    out.push({ label: "Monthly Fee", amount: Number(v.monthly), frequency: "monthly" });
  }
  return [...out, ...(Array.isArray(v?.extra) ? v.extra : [])];
};

// Course modules: addable rows of { title, hours }.
const readModules = (mods) =>
  Array.isArray(mods) ? mods.map((m) => ({ title: m?.title || "", hours: m?.hours ?? "" })) : [];
const writeModules = (rows) =>
  (Array.isArray(rows) ? rows : [])
    .filter((r) => String(r?.title || "").trim())
    .map((r, i) => ({ title: r.title, hours: r.hours === "" || r.hours == null ? 0 : Number(r.hours), order: i + 1 }));

// Weekly class schedule: a set of class days + one shared start/end time.
const CLASS_DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const readSchedule = (sched) => {
  const arr = Array.isArray(sched) ? sched : [];
  return {
    days: [...new Set(arr.map((s) => s?.day).filter(Boolean))],
    startTime: arr[0]?.startTime || "",
    endTime: arr[0]?.endTime || "",
  };
};
const writeSchedule = (v) =>
  Array.isArray(v?.days)
    ? v.days.map((day) => ({ day, startTime: v.startTime || "", endTime: v.endTime || "" }))
    : [];

function buildForm(fields, defaults = {}, row) {
  const form = { ...defaults };
  for (const f of fields) {
    const raw = row ? row[f.name] : defaults[f.name];
    switch (f.type) {
      case "boolean":
        form[f.name] = raw === undefined ? (f.defaultValue ?? true) : Boolean(raw);
        break;
      case "json":
        form[f.name] = raw === undefined || raw === null ? "" : (typeof raw === "string" ? raw : JSON.stringify(raw, null, 2));
        break;
      case "date":
        form[f.name] = raw ? toDateInput(raw) : "";
        break;
      case "datetime":
        form[f.name] = raw ? new Date(raw).toISOString().slice(0, 16) : "";
        break;
      case "ref":
        form[f.name] = pickRefId(raw);
        break;
      case "number":
      case "money":
        form[f.name] = raw === undefined || raw === null ? "" : raw;
        break;
      case "fees":
        form[f.name] = readFees(raw);
        break;
      case "modules":
        form[f.name] = readModules(raw);
        break;
      case "schedule":
        form[f.name] = readSchedule(raw);
        break;
      default:
        form[f.name] = raw ?? "";
    }
  }
  return form;
}

function serialize(fields, form) {
  const out = {};
  for (const f of fields) {
    const v = form[f.name];
    switch (f.type) {
      case "boolean":
        out[f.name] = Boolean(v);
        break;
      case "number":
      case "money":
        out[f.name] = v === "" || v === null || v === undefined ? 0 : Number(v);
        break;
      case "json":
        if (v === "" || v === null || v === undefined) out[f.name] = undefined;
        else out[f.name] = typeof v === "string" ? JSON.parse(v) : v;
        break;
      case "ref":
        out[f.name] = v === "" ? undefined : v;
        break;
      case "fees":
        out[f.name] = writeFees(v);
        break;
      case "modules":
        out[f.name] = writeModules(v);
        break;
      case "schedule":
        out[f.name] = writeSchedule(v);
        break;
      case "date":
      case "datetime":
        out[f.name] = v === "" ? undefined : v;
        break;
      default:
        out[f.name] = v;
    }
  }
  return out;
}

export default function ResourceManager({
  title, subtitle, resource, fields, defaults = {}, filters = [],
  searchPlaceholder = "Search…", params, headerExtra, extraActions,
  canCreate = true, canEdit = true, canDelete = true, itemLabel = "record",
  createLabel, onSaved, emptyMessage,
}) {
  const toast = useToast();
  const { money: fmtMoney, phone: fmtPhone } = useOrgConfig();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [activeFilters, setActiveFilters] = useState({});
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => buildForm(fields, defaults));
  const [saving, setSaving] = useState(false);
  const [refOptions, setRefOptions] = useState({});

  const reload = () => setTick((t) => t + 1);

  const load = () => {
    setLoading(true);
    const query = { page, limit: 10, ...(params || {}) };
    if (q) query.q = q;
    for (const [k, v] of Object.entries(activeFilters)) if (v) query[k] = v;
    resource.list(query)
      .then((res) => {
        const failure = softFailure(res);
        if (failure) { setRows([]); setMeta({ page: 1, pages: 1, total: 0 }); toast.error(failure); return; }
        const body = unwrapBody(res) || {};
        const items = listOf(res);
        setRows(items);
        setMeta({ page: body.page || 1, pages: body.pages || 1, total: body.total ?? items.length });
      })
      .catch(() => toast.error(`Could not load ${title || "records"}.`))
      .finally(() => setLoading(false));
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [page, tick]);

  // Load reference (foreign-key) option lists used by <select> / ref fields.
  useEffect(() => {
    let alive = true;
    fields.forEach((f) => {
      if (f.type === "ref" && typeof f.load === "function") {
        Promise.resolve(f.load())
          .then((data) => {
            if (!alive) return;
            const items = listOf(data);
            setRefOptions((prev) => ({ ...prev, [f.name]: items }));
          })
          .catch(() => {});
      }
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);

  const labelFor = (field, id) => {
    const items = refOptions[field.name] || [];
    const found = items.find((it) => String(it._id ?? it.id) === String(id));
    if (!found) return id || "—";
    return typeof field.optionLabel === "function" ? field.optionLabel(found) : (found[field.optionLabel] ?? found.name ?? found.title ?? found._id);
  };

  const openCreate = () => { setEditing(null); setForm(buildForm(fields, defaults)); setOpen(true); };
  const openEdit = (row) => { setEditing(row); setForm(buildForm(fields, defaults, row)); setOpen(true); };

  const save = async (e) => {
    e.preventDefault();
    const missing = fields.find((f) => f.required && (form[f.name] === "" || form[f.name] === undefined || form[f.name] === null));
    if (missing) { toast.error(`${missing.label} is required.`); return; }
    setSaving(true);
    try {
      const body = serialize(fields, form);
      const res = editing ? await resource.update(editing._id, body) : await resource.create(body);
      const failure = softFailure(res);
      if (failure) { toast.error(failure); return; }
      toast.success(editing ? `${itemLabel} updated.` : `${itemLabel} created.`);
      setOpen(false);
      onSaved && onSaved();
      reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || `Could not save the ${itemLabel}.`);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete this ${itemLabel}?`)) return;
    try {
      const res = await resource.remove(row._id);
      const failure = softFailure(res);
      if (failure) { toast.error(failure); return; }
      toast.success(`${itemLabel} deleted.`);
      reload();
    }
    catch (err) { toast.error(err?.response?.data?.message || `Could not delete the ${itemLabel}.`); }
  };

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  const cellValue = (field, row) => {
    if (field.render) return field.render(row);
    const v = row[field.name];
    if (field.type === "boolean") return <StatusBadge status={v === false ? "inactive" : "active"} />;
    if (field.type === "ref") return labelFor(field, pickRefId(v));
    if (field.type === "money") return typeof v === "number" ? fmtMoney(v) : (v ?? "—");
    if (field.type === "phone") return v ? fmtPhone(v) : "—";
    if (field.type === "image") return v
      ? <img src={v} alt={field.label || "image"} className="h-10 w-10 rounded-md border bg-muted object-cover" />
      : "—";
    if ((field.type === "date" || field.type === "datetime") && v) {
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("en-GB");
    }
    if (v === undefined || v === null || v === "") return "—";
    return String(v);
  };

  const columns = [
    ...fields.filter((f) => f.col).map((f) => ({
      key: f.name,
      header: f.tableLabel || f.label,
      render: (row) => cellValue(f, row),
    })),
    ...(canEdit || canDelete || extraActions ? [{
      key: "_actions", header: "", className: "text-right",
      render: (row) => (
        <div className="flex justify-end gap-1">
          {extraActions && extraActions(row)}
          {canEdit && <Button variant="ghost" size="icon" onClick={() => openEdit(row)}><Pencil className="h-4 w-4" /></Button>}
          {canDelete && <Button variant="ghost" size="icon" onClick={() => remove(row)}><Trash2 className="h-4 w-4 text-destructive" /></Button>}
        </div>
      ),
    }] : []),
  ];

  const renderInput = (f) => {
    const v = form[f.name];
    switch (f.type) {
      case "textarea":
        return <Textarea value={v ?? ""} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} />;
      case "json":
        return <Textarea className="font-mono text-xs" value={v ?? ""} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder || "[ { … } ]"} />;
      case "boolean":
        return (
          <Select value={v ? "true" : "false"} onChange={(e) => set(f.name, e.target.value === "true")}>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </Select>
        );
      case "select":
        return (
          <Select value={v ?? ""} onChange={(e) => set(f.name, e.target.value)}>
            <option value="">— Select —</option>
            {asOptions(f.options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        );
      case "ref":
        return (
          <Select value={v ?? ""} onChange={(e) => set(f.name, e.target.value)}>
            <option value="">— Select —</option>
            {(refOptions[f.name] || []).map((it) => {
              const id = it._id ?? it.id;
              const label = typeof f.optionLabel === "function" ? f.optionLabel(it) : (it[f.optionLabel] ?? it.name ?? it.title ?? id);
              return <option key={id} value={id}>{label}</option>;
            })}
          </Select>
        );
      case "number":
      case "money":
        return <Input type="number" step={f.step || "any"} min={f.min} max={f.max} value={v ?? ""} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} />;
      case "image":
        return <ImageUploader value={v || ""} onChange={(url) => set(f.name, url)} folder={f.folder} label={f.label} />;
      case "fees": {
        const fee = v || { admission: "", monthly: "", extra: [] };
        const setFee = (key, val) => set(f.name, { ...fee, [key]: val });
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Admission Fee (৳)</label>
              <Input type="number" min="0" step="any" value={fee.admission ?? ""} onChange={(e) => setFee("admission", e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Monthly / Course Fee (৳)</label>
              <Input type="number" min="0" step="any" value={fee.monthly ?? ""} onChange={(e) => setFee("monthly", e.target.value)} placeholder="0" />
            </div>
          </div>
        );
      }
      case "modules": {
        const rows = Array.isArray(v) ? v : [];
        const setRow = (i, key, val) => set(f.name, rows.map((r, j) => (j === i ? { ...r, [key]: val } : r)));
        return (
          <div className="space-y-2">
            {rows.length === 0 && <p className="text-xs text-muted-foreground">No modules yet — add one below.</p>}
            {rows.map((r, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input value={r.title || ""} onChange={(e) => setRow(i, "title", e.target.value)} placeholder="Module title" />
                <Input type="number" min="0" className="w-28" value={r.hours ?? ""} onChange={(e) => setRow(i, "hours", e.target.value)} placeholder="Hours" />
                <Button type="button" variant="ghost" size="icon" onClick={() => set(f.name, rows.filter((_, j) => j !== i))}><X className="h-4 w-4 text-destructive" /></Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => set(f.name, [...rows, { title: "", hours: "" }])}><Plus className="h-4 w-4" /> Add module</Button>
          </div>
        );
      }
      case "schedule": {
        const sch = v || { days: [], startTime: "", endTime: "" };
        const toggleDay = (day) => {
          const days = sch.days.includes(day) ? sch.days.filter((d) => d !== day) : [...sch.days, day];
          set(f.name, { ...sch, days });
        };
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {CLASS_DAYS.map((day) => (
                <button
                  type="button"
                  key={day}
                  onClick={() => toggleDay(day)}
                  className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${sch.days.includes(day) ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent"}`}
                >
                  {day}
                </button>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Start time</label>
                <Input type="time" value={sch.startTime || ""} onChange={(e) => set(f.name, { ...sch, startTime: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">End time</label>
                <Input type="time" value={sch.endTime || ""} onChange={(e) => set(f.name, { ...sch, endTime: e.target.value })} />
              </div>
            </div>
          </div>
        );
      }
      case "date":
        return <Input type="date" value={v ?? ""} onChange={(e) => set(f.name, e.target.value)} />;
      case "datetime":
        return <Input type="datetime-local" value={v ?? ""} onChange={(e) => set(f.name, e.target.value)} />;
      case "time":
        return <Input type="time" value={v ?? ""} onChange={(e) => set(f.name, e.target.value)} />;
      default:
        return <Input type={f.type === "password" ? "password" : "text"} value={v ?? ""} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} />;
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <div className="min-w-0">
          {title && <h2 className="text-xl font-bold tracking-tight">{title}</h2>}
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="sm:ml-auto flex flex-wrap items-center gap-2">
          {headerExtra}
          {canCreate && <Button onClick={openCreate}><Plus className="h-4 w-4" /> {createLabel || `New ${itemLabel}`}</Button>}
        </div>
      </div>

      <SectionCard bodyClassName="p-0">
        <div className="p-4 border-b flex flex-wrap items-center gap-3">
          <SearchBar
            value={q}
            onChange={setQ}
            placeholder={searchPlaceholder}
            onSubmit={() => { if (page === 1) reload(); else setPage(1); }}
          >
            {filters.map((flt) => (
              <Select
                key={flt.name}
                className="w-auto"
                value={activeFilters[flt.name] || ""}
                onChange={(e) => {
                  setActiveFilters((a) => ({ ...a, [flt.name]: e.target.value }));
                  setPage(1);
                  reload();
                }}
              >
                <option value="">{flt.label || "All"}</option>
                {asOptions(flt.options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Select>
            ))}
          </SearchBar>
        </div>
        <div className="p-4">
          <DataTable
            columns={columns}
            rows={rows}
            loading={loading}
            empty={emptyMessage ? <EmptyState title={emptyMessage} /> : undefined}
          />
          <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPage={setPage} />
        </div>
      </SectionCard>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${itemLabel}` : `New ${itemLabel}`}
        size="xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : `Save ${itemLabel}`}</Button>
          </>
        }
      >
        <form onSubmit={save} className="grid sm:grid-cols-2 gap-4">
          {fields.filter((f) => !f.formOnly).map((f) => (
            <FormField
              key={f.name}
              label={f.label}
              required={f.required}
              hint={f.hint}
              className={f.span === "full" ? "sm:col-span-2" : undefined}
            >
              {renderInput(f)}
            </FormField>
          ))}
        </form>
      </Modal>
    </div>
  );
}
