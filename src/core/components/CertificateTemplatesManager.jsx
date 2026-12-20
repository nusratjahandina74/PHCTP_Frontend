import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, RotateCcw } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import {
  SectionCard, DataTable, Pagination, SearchBar, FormField, Modal, StatusBadge, Textarea, useToast,
} from "./common.jsx";
import ImageUploader from "./ImageUploader.jsx";
import CertificateCanvas, { DEFAULT_DESIGN, SAMPLE_CERT_DATA, normalizeDesign } from "./CertificateCanvas.jsx";

// ---------------------------------------------------------------------------
// Certificate templates — visual builder. Replaces the raw "Design (JSON)" /
// "Fields (JSON)" editors with a form (header texts, two top logos, watermark +
// opacity, two signature blocks) and a live A4-landscape preview. Everything is
// stored in the template's existing `design` object, so the backend routes and
// the `writable` list are unchanged.
// ---------------------------------------------------------------------------

const newForm = () => ({ name: "", order: 0, isActive: true, design: normalizeDesign({}) });

const unwrap = (res) =>
  res && typeof res === "object" && res.items === undefined && res.success === undefined && res.data && !Array.isArray(res.data) ? res.data : res;

const SAMPLE_URL = "https://example.org/verify/certificate/SAMPLE-PREVIEW";

export default function CertificateTemplatesManager({ resource, subtitle }) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(newForm());
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    resource.list({ page, q: q || undefined })
      .then((raw) => {
        const res = unwrap(raw) || {};
        if (res.success === false) { setRows([]); toast.error(res.message || "Could not load templates."); return; }
        const items = Array.isArray(res) ? res : res.items || [];
        setRows(items);
        setMeta({ page: res.page || 1, pages: res.pages || 1, total: res.total ?? items.length });
      })
      .catch(() => toast.error("Could not load templates."))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [page, tick]);

  const reload = () => setTick((t) => t + 1);

  const openNew = () => { setEditing(null); setForm(newForm()); setOpen(true); };
  const openEdit = (row) => {
    const design = normalizeDesign(row.design);
    if (!design.leftLogo && row.logo) design.leftLogo = row.logo; // older templates kept one logo in `logo`
    setEditing(row);
    setForm({ name: row.name || "", order: row.order ?? 0, isActive: row.isActive !== false, design });
    setOpen(true);
  };

  const setDesign = (patch) => setForm((f) => ({ ...f, design: { ...f.design, ...patch } }));
  const setSig = (key, patch) => setForm((f) => ({ ...f, design: { ...f.design, [key]: { ...f.design[key], ...patch } } }));

  const save = async (e) => {
    e?.preventDefault?.();
    if (!form.name.trim()) { toast.error("Template name is required."); return; }
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        order: Number(form.order) || 0,
        isActive: !!form.isActive,
        logo: form.design.leftLogo || "",
        design: form.design,
      };
      const res = unwrap(editing ? await resource.update(editing._id, body) : await resource.create(body));
      if (res?.success === false) { toast.error(res.message || "Could not save the template."); return; }
      toast.success(editing ? "Template updated." : "Template created.");
      setOpen(false);
      reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the template.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm("Delete this template permanently?")) return;
    try {
      const res = unwrap(await resource.remove(row._id));
      if (res?.success === false) { toast.error(res.message || "Could not delete the template."); return; }
      toast.success("Template deleted.");
      if (rows.length === 1 && page > 1) setPage(page - 1); else reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not delete the template.");
    }
  };

  const columns = [
    {
      key: "name", header: "Template",
      render: (r) => {
        const d = normalizeDesign(r.design);
        return (
          <div>
            <div className="font-medium">{r.name}</div>
            <div className="text-xs text-muted-foreground line-clamp-1">{d.projectSubtitle}</div>
          </div>
        );
      },
    },
    {
      key: "logos", header: "Logos",
      render: (r) => {
        const d = normalizeDesign(r.design);
        const logos = [d.leftLogo || r.logo, d.rightLogo].filter(Boolean);
        return logos.length
          ? <div className="flex gap-1">{logos.map((src, i) => <img key={i} src={src} alt="" className="h-9 w-9 rounded-md border bg-muted object-contain" />)}</div>
          : "—";
      },
    },
    { key: "order", header: "Order", render: (r) => r.order ?? 0 },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.isActive === false ? "inactive" : "active"} /> },
    {
      key: "actions", header: "", className: "text-right",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /> Edit</Button>
          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700" onClick={() => remove(r)}><Trash2 className="h-4 w-4" /> Delete</Button>
        </div>
      ),
    },
  ];

  const d = form.design;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="text-sm text-muted-foreground">{subtitle}</p>
        <Button onClick={openNew}><Plus className="h-4 w-4" /> New template</Button>
      </div>

      <SectionCard bodyClassName="p-0">
        <div className="p-4 border-b">
          <SearchBar value={q} onChange={setQ} placeholder="Search templates…" onSubmit={() => { if (page === 1) reload(); else setPage(1); }} />
        </div>
        <div className="p-4">
          <DataTable columns={columns} rows={rows} loading={loading} />
          <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPage={setPage} />
        </div>
      </SectionCard>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit certificate template" : "New certificate template"}
        description="Customize the certificate on the left — the preview on the right updates instantly."
        size="xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create template"}</Button>
          </>
        }
      >
        <form onSubmit={save} className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* ---------------- Customizer ---------------- */}
          <div className="space-y-5 min-w-0">
            <section className="space-y-3">
              <FormField label="Template name" required>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. PHCTP Standard Certificate" />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Display order">
                  <Input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
                </FormField>
                <label className="flex items-end gap-2 pb-2 text-sm">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                  Active
                </label>
              </div>
            </section>

            <section className="space-y-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Header texts</h4>
                <Button type="button" variant="ghost" size="sm" onClick={() => setDesign({ orgTitle: DEFAULT_DESIGN.orgTitle, projectSubtitle: DEFAULT_DESIGN.projectSubtitle })}>
                  <RotateCcw className="h-3.5 w-3.5" /> Defaults
                </Button>
              </div>
              <FormField label="Main organization title">
                <Textarea rows={2} value={d.orgTitle} onChange={(e) => setDesign({ orgTitle: e.target.value })} />
              </FormField>
              <FormField label="Project subtitle">
                <Input value={d.projectSubtitle} onChange={(e) => setDesign({ projectSubtitle: e.target.value })} />
              </FormField>
            </section>

            <section className="space-y-3 border-t pt-4">
              <h4 className="text-sm font-semibold">Top logos</h4>
              <FormField label="Left — GBSKS logo">
                <ImageUploader value={d.leftLogo} onChange={(url) => setDesign({ leftLogo: url })} folder="logo" label="GBSKS logo" />
              </FormField>
              <FormField label="Right — Austrian Doctors logo">
                <ImageUploader value={d.rightLogo} onChange={(url) => setDesign({ rightLogo: url })} folder="logo" label="Austrian Doctors logo" />
              </FormField>
            </section>

            <section className="space-y-3 border-t pt-4">
              <h4 className="text-sm font-semibold">Center watermark</h4>
              <FormField label="Watermark logo">
                <ImageUploader value={d.watermarkLogo} onChange={(url) => setDesign({ watermarkLogo: url })} folder="logo" label="Watermark logo" />
              </FormField>
              <div>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="font-medium">Watermark opacity</span>
                  <span className="text-muted-foreground tabular-nums">{d.watermarkOpacity}%</span>
                </div>
                <input
                  type="range" min={5} max={40} step={1}
                  value={d.watermarkOpacity}
                  onChange={(e) => setDesign({ watermarkOpacity: Number(e.target.value) })}
                  className="w-full accent-primary"
                />
                <div className="flex justify-between text-[11px] text-muted-foreground"><span>5% (light)</span><span>40% (deep)</span></div>
              </div>
            </section>

            <section className="space-y-3 border-t pt-4">
              <h4 className="text-sm font-semibold">Left signature</h4>
              <FormField label="Title">
                <Input value={d.leftSignature.title} onChange={(e) => setSig("leftSignature", { title: e.target.value })} />
              </FormField>
              <FormField label="Name (optional)">
                <Input value={d.leftSignature.name} onChange={(e) => setSig("leftSignature", { name: e.target.value })} />
              </FormField>
              <FormField label="Signature image (optional)">
                <ImageUploader value={d.leftSignature.image} onChange={(url) => setSig("leftSignature", { image: url })} folder="logo" label="Signature" />
              </FormField>
            </section>

            <section className="space-y-3 border-t pt-4">
              <h4 className="text-sm font-semibold">Right signature</h4>
              <FormField label="Title">
                <Input value={d.rightSignature.title} onChange={(e) => setSig("rightSignature", { title: e.target.value })} />
              </FormField>
              <FormField label="Name">
                <Input value={d.rightSignature.name} onChange={(e) => setSig("rightSignature", { name: e.target.value })} />
              </FormField>
              <FormField label="Signature image (optional)">
                <ImageUploader value={d.rightSignature.image} onChange={(url) => setSig("rightSignature", { image: url })} folder="logo" label="Signature" />
              </FormField>
            </section>
          </div>

          {/* ---------------- Live preview ---------------- */}
          <div className="min-w-0">
            <div className="lg:sticky lg:top-0">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold">Live preview</h4>
                <span className="text-xs text-muted-foreground">A4 landscape · sample data</span>
              </div>
              <CertificateCanvas design={d} data={SAMPLE_CERT_DATA} verifyUrl={SAMPLE_URL} placeholders />
              <p className="mt-2 text-xs text-muted-foreground">
                The trainee, parents, course, batch, issue date and QR code are filled in automatically when a certificate is issued.
              </p>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
