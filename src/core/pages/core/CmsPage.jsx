import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, ChevronDown } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Badge } from "../../../components/ui/badge";
import {
  PageHeader, SectionCard, DataTable, Pagination, SearchBar, FormField, Modal,
  StatusBadge, Loading, Select, Textarea, useToast,
} from "../../components/common.jsx";
import ImageUploader from "../../components/ImageUploader.jsx";
import { api } from "../../api/crud.js";

// ---------------------------------------------------------------------------
// Website CMS editor. Five editable content types (pages, services, news,
// stories, donation causes) drive the entire public site.
//
// The GBSKS Main, PHCTP and Primary Health Care landing pages are each a CMS
// "page" (slug home / training / medical). Their hero banner and every ordered
// section (about, courses, services, stats, notices, CTA…) are edited here with
// a structured Add/Edit/Delete/reorder editor — no JSON, no hard-coding. Saving
// writes straight to the API, so the public site updates immediately.
// ---------------------------------------------------------------------------

const PROJECT_OPTIONS = [
  { value: "general", label: "General" },
  { value: "school", label: "School" },
  { value: "training", label: "PHCTP Training" },
  { value: "medical", label: "Primary Health Care" },
];

// Panels a Notice can be targeted to. Empty selection = untargeted news/event
// shown everywhere; a targeted notice only appears on the panels it names.
const PANEL_OPTIONS = [
  { value: "public", label: "Public Website (Global)" },
  { value: "school", label: "School Panel" },
  { value: "training", label: "PHCTP Training Panel" },
  { value: "medical", label: "Medical Panel" },
  { value: "donor", label: "Donor Panel" },
];

// Every section type the landing pages understand, and the item fields each one
// exposes. Adding a new block type is a one-line change here plus a renderer.
const SECTION_TYPES = [
  { value: "text", label: "Text / notice" },
  { value: "about", label: "About (history / mission / vision)" },
  { value: "services", label: "Services / cards" },
  { value: "courses", label: "Live courses" },
  { value: "doctors", label: "Live doctors" },
  { value: "stats", label: "Stats" },
  { value: "cta", label: "Call to action" },
  { value: "gallery", label: "Gallery (photos / video)" },
  { value: "blog", label: "Blog & News" },
  { value: "leadership", label: "Chairman / leadership message" },
  { value: "testimonials", label: "Donors & testimonials" },
  { value: "contact", label: "Contact + WhatsApp" },
  { value: "faq", label: "FAQ" },
  { value: "map", label: "Map / address" },
];

const ITEM_FIELDS = {
  text: [],
  about: ["icon", "label", "title", "text"],
  courses: [],
  doctors: [],
  services: ["icon", "title", "text", "label", "link"],
  stats: ["label", "value"],
  cta: ["title", "link"],
  gallery: ["image", "title", "link"],
  blog: [],
  leadership: ["image", "title", "label", "text"],
  testimonials: ["image", "title", "label", "text"],
  contact: [],
  faq: ["title", "text"],
  map: ["title", "text", "link"],
};

const ITEM_LABELS = {
  icon: "Icon key", title: "Title", text: "Text", value: "Value", label: "Badge / time",
  link: "Link / video URL", image: "Image",
};

const RESOURCES = {
  pages: {
    label: "Pages", resource: () => api.cmsPages, searchable: true, searchKey: "title",
    columns: [
      { key: "title", header: "Title", render: (r) => <span className="font-medium">{r.title}</span> },
      { key: "slug", header: "Slug", render: (r) => <span className="font-mono text-xs">/{r.slug}</span> },
      { key: "sections", header: "Sections", render: (r) => (r.sections?.length || 0) },
      { key: "isPublished", header: "Published", render: (r) => <StatusBadge status={r.isPublished === false ? "draft" : "published"} /> },
    ],
    fields: [
      { name: "slug", label: "Slug", required: true, hint: "URL key: home (Main site), training (PHCTP), medical (Primary Health Care)" },
      { name: "title", label: "Title", required: true },
      { name: "subtitle", label: "Subtitle" },
      { name: "hero.heading", label: "Hero heading", span: 2 },
      { name: "hero.subheading", label: "Hero subheading", type: "textarea", span: 2 },
      { name: "hero.image", label: "Hero banner image", type: "image", span: 2, hint: "Optional background image shown behind the hero text." },
      { name: "hero.slides", label: "Hero slides (banner slider)", type: "slides", span: 2, hint: "Add multiple slides for the auto-rotating hero banner — each with its own image, heading and button. Leave empty to use the single hero fields above." },
      { name: "hero.ctaLabel", label: "Hero button label" },
      { name: "hero.ctaLink", label: "Hero button link" },
      { name: "sections", label: "Page sections", type: "sections", span: 2, hint: "Add, edit, reorder or remove every block on this landing page." },
      { name: "isPublished", label: "Published", type: "checkbox" },
      { name: "order", label: "Order", type: "number" },
    ],
  },
  services: {
    label: "Services", resource: () => api.cmsServices, searchable: true,
    columns: [
      { key: "title", header: "Title", render: (r) => <span className="font-medium">{r.title}</span> },
      { key: "projectKey", header: "Project", render: (r) => <span className="capitalize text-xs rounded bg-muted px-1.5 py-0.5">{r.projectKey}</span> },
      { key: "description", header: "Description", render: (r) => <span className="text-muted-foreground line-clamp-1">{r.description}</span> },
      { key: "isActive", header: "Status", render: (r) => <StatusBadge status={r.isActive === false ? "inactive" : "active"} /> },
    ],
    fields: [
      { name: "title", label: "Title", required: true, span: 2 },
      { name: "projectKey", label: "Project", type: "select", options: PROJECT_OPTIONS },
      { name: "icon", label: "Icon key", hint: "school | training | medical | award | briefcase | pill" },
      { name: "description", label: "Description", type: "textarea", span: 2 },
      { name: "link", label: "Link", span: 2 },
      { name: "order", label: "Order", type: "number" },
      { name: "isActive", label: "Active", type: "checkbox" },
    ],
  },
  news: {
    label: "News & Events", resource: () => api.cmsNews, searchable: true,
    columns: [
      { key: "title", header: "Title", render: (r) => <span className="font-medium">{r.title}</span> },
      { key: "category", header: "Category", render: (r) => <span className="capitalize text-xs rounded bg-muted px-1.5 py-0.5">{r.category}</span> },
      { key: "targetPanels", header: "Panels", render: (r) => (r.targetPanels?.length ? r.targetPanels.join(", ") : <span className="text-muted-foreground">All</span>) },
      { key: "isActive", header: "Status", render: (r) => <StatusBadge status={r.isActive === false ? "inactive" : "active"} /> },
    ],
    fields: [
      { name: "title", label: "Title", required: true, span: 2 },
      { name: "slug", label: "Slug", required: true, span: 2 },
      { name: "category", label: "Category", type: "select", options: [{ value: "news", label: "News" }, { value: "event", label: "Event" }, { value: "notice", label: "Notice" }] },
      { name: "image", label: "Image", type: "image" },
      { name: "targetPanels", label: "Target panels", type: "multiselect", options: PANEL_OPTIONS, span: 2, hint: "Leave all unchecked for an untargeted news/event shown everywhere. For a Notice, pick the panels that should see it." },
      { name: "excerpt", label: "Excerpt", type: "textarea", span: 2 },
      { name: "body", label: "Body", type: "textarea", span: 2 },
      { name: "isActive", label: "Active", type: "checkbox" },
    ],
  },
  stories: {
    label: "Success Stories", resource: () => api.cmsStories, searchable: true,
    columns: [
      { key: "title", header: "Title", render: (r) => <span className="font-medium">{r.title}</span> },
      { key: "personName", header: "Person" },
      { key: "projectKey", header: "Project", render: (r) => <span className="capitalize text-xs rounded bg-muted px-1.5 py-0.5">{r.projectKey}</span> },
      { key: "isActive", header: "Status", render: (r) => <StatusBadge status={r.isActive === false ? "inactive" : "active"} /> },
    ],
    fields: [
      { name: "title", label: "Title", required: true, span: 2 },
      { name: "personName", label: "Person name" },
      { name: "projectKey", label: "Project", type: "select", options: PROJECT_OPTIONS },
      { name: "photo", label: "Photo", type: "image", span: 2 },
      { name: "story", label: "Story", type: "textarea", span: 2 },
      { name: "order", label: "Order", type: "number" },
      { name: "isActive", label: "Active", type: "checkbox" },
    ],
  },
  causes: {
    label: "Donation Causes", resource: () => api.cmsCauses, searchable: true,
    columns: [
      { key: "title", header: "Title", render: (r) => <span className="font-medium">{r.title}</span> },
      { key: "targetAmount", header: "Target", render: (r) => Number(r.targetAmount || 0).toLocaleString() },
      { key: "collectedAmount", header: "Collected", render: (r) => Number(r.collectedAmount || 0).toLocaleString() },
      { key: "isActive", header: "Status", render: (r) => <StatusBadge status={r.isActive === false ? "inactive" : "active"} /> },
    ],
    fields: [
      { name: "title", label: "Title", required: true, span: 2 },
      { name: "slug", label: "Slug", required: true, span: 2 },
      { name: "description", label: "Description", type: "textarea", span: 2 },
      { name: "image", label: "Image", type: "image", span: 2 },
      { name: "targetAmount", label: "Target amount", type: "number" },
      { name: "collectedAmount", label: "Collected amount", type: "number" },
      { name: "isActive", label: "Active", type: "checkbox" },
    ],
  },
  impactCounters: {
    label: "Impact Counters", resource: () => api.cmsImpactCounters, searchable: true,
    columns: [
      { key: "label", header: "Label", render: (r) => <span className="font-medium">{r.label}</span> },
      { key: "valueType", header: "Source", render: (r) => <span className="text-xs rounded bg-muted px-1.5 py-0.5">{r.valueType === "custom" ? "Custom" : "Auto"}</span> },
      { key: "metric", header: "Value", render: (r) => (r.valueType === "custom" ? `Manual: ${Number(r.value || 0).toLocaleString()}` : (r.metric || "—")) },
      { key: "order", header: "Order" },
      { key: "isActive", header: "Status", render: (r) => <StatusBadge status={r.isActive === false ? "inactive" : "active"} /> },
    ],
    fields: [
      { name: "label", label: "Label", required: true, span: 2 },
      { name: "icon", label: "Icon key", hint: "school | training | medical | heart | staff | award | building | donor | patients" },
      { name: "valueType", label: "Value source", type: "select", options: [{ value: "auto", label: "Auto (live DB count)" }, { value: "custom", label: "Custom value" }] },
      { name: "metric", label: "Auto metric", span: 2, hint: "Used when source = Auto. e.g. schoolBranches, medicalBranches, trainingBranches, branches, donors, staff, studentsTrainees, students, trainees, patients" },
      { name: "value", label: "Custom value", type: "number", hint: "Used when source = Custom." },
      { name: "suffix", label: "Suffix", hint: "Optional, e.g. + or %" },
      { name: "order", label: "Order", type: "number" },
      { name: "isActive", label: "Active", type: "checkbox" },
    ],
  },
};

const TABS = [...Object.keys(RESOURCES), "footercontact"];
const TAB_LABELS = { ...Object.fromEntries(Object.entries(RESOURCES).map(([k, v]) => [k, v.label])), footercontact: "Footer & Contact" };

const getPath = (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
const setPath = (obj, path, value) => {
  const keys = path.split(".");
  const clone = { ...obj };
  let cur = clone;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value;
    else { cur[k] = { ...(cur[k] || {}) }; cur = cur[k]; }
  });
  return clone;
};
const clone = (v) => (v ? JSON.parse(JSON.stringify(v)) : v);

// ---------------------------------------------------------------------------
// Structured page-sections editor (replaces the old raw-JSON textarea).
// ---------------------------------------------------------------------------

function SectionRow({ section, index, total, onUpdate, onRemove, onMove }) {
  const [open, setOpen] = useState(index === 0);
  const itemFields = ITEM_FIELDS[section.type] || [];
  const items = Array.isArray(section.items) ? section.items : [];
  const setItems = (next) => onUpdate({ items: next });
  const setItem = (j, key, value) => setItems(items.map((it, k) => (k === j ? { ...it, [key]: value } : it)));

  return (
    <div className="rounded-lg border bg-muted/30">
      <div className="flex items-center gap-1.5 p-3">
        <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1.5 text-sm font-medium flex-1 min-w-0 text-left">
          <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", !open && "-rotate-90")} />
          <span className="truncate">{section.title || "Untitled section"}</span>
        </button>
        <Badge variant="secondary" className="hidden sm:inline-flex capitalize">{(SECTION_TYPES.find((t) => t.value === section.type) || {}).label || section.type}</Badge>
        <Button type="button" variant="ghost" size="icon" disabled={index === 0} onClick={() => onMove(-1)} title="Move up"><ArrowUp className="h-4 w-4" /></Button>
        <Button type="button" variant="ghost" size="icon" disabled={index === total - 1} onClick={() => onMove(1)} title="Move down"><ArrowDown className="h-4 w-4" /></Button>
        <Button type="button" variant="ghost" size="icon" onClick={onRemove} title="Remove section"><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>

      {open && (
        <div className="p-3 pt-0 space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <FormField label="Section type">
              <Select
                value={section.type || "text"}
                onChange={(e) => onUpdate({ type: e.target.value })}
              >
                {SECTION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
            </FormField>
            <FormField label="Anchor key" hint="Optional id, e.g. about, batches.">
              <Input value={section.key || ""} onChange={(e) => onUpdate({ key: e.target.value })} />
            </FormField>
            <FormField label="Title"><Input value={section.title || ""} onChange={(e) => onUpdate({ title: e.target.value })} /></FormField>
            <FormField label="Subtitle"><Input value={section.subtitle || ""} onChange={(e) => onUpdate({ subtitle: e.target.value })} /></FormField>
          </div>

          <FormField label="Body / description" hint="Shown under the section title.">
            <Textarea rows={3} value={section.body || ""} onChange={(e) => onUpdate({ body: e.target.value })} />
          </FormField>

          <div className="grid sm:grid-cols-2 gap-3 items-end">
            <FormField label="Display order"><Input type="number" value={section.order ?? 0} onChange={(e) => onUpdate({ order: Number(e.target.value) })} /></FormField>
            <label className="flex items-center gap-2 h-9">
              <input type="checkbox" className="h-4 w-4" checked={section.isActive !== false} onChange={(e) => onUpdate({ isActive: e.target.checked })} />
              <span className="text-sm">Visible on the site</span>
            </label>
          </div>

          {itemFields.length > 0 && (
            <div className="rounded-md border bg-background p-3 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Items</div>
              {items.length === 0 && <p className="text-xs text-muted-foreground">No items yet — add one below.</p>}
              {items.map((it, j) => (
                <div key={j} className="rounded-md border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Item {j + 1}</span>
                    <Button type="button" variant="ghost" size="icon" onClick={() => setItems(items.filter((_, k) => k !== j))}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {itemFields.map((f) => (
                      <FormField key={f} label={ITEM_LABELS[f]}>
                        {f === "text" ? (
                          <Textarea rows={2} value={it[f] || ""} onChange={(e) => setItem(j, f, e.target.value)} />
                        ) : f === "image" ? (
                          <ImageUploader value={it[f] || ""} onChange={(url) => setItem(j, f, url)} folder="landing" label="item image" />
                        ) : (
                          <Input value={it[f] || ""} onChange={(e) => setItem(j, f, e.target.value)} />
                        )}
                      </FormField>
                    ))}
                  </div>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => setItems([...items, {}])}><Plus className="h-4 w-4" /> Add item</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SectionsEditor({ value, onChange }) {
  const sections = Array.isArray(value) ? value : [];
  const update = (i, patch) => onChange(sections.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const remove = (i) => onChange(sections.filter((_, idx) => idx !== i));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const add = () => onChange([...sections, { key: "", type: "text", title: "", subtitle: "", body: "", order: sections.length + 1, isActive: true, items: [] }]);

  return (
    <div className="space-y-3">
      {sections.length === 0 && <p className="text-sm text-muted-foreground">No sections yet. Add one to build this page.</p>}
      {sections.map((s, i) => (
        <SectionRow
          key={i}
          section={s}
          index={i}
          total={sections.length}
          onUpdate={(patch) => update(i, patch)}
          onRemove={() => remove(i)}
          onMove={(d) => move(i, d)}
        />
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add}><Plus className="h-4 w-4" /> Add section</Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Hero banner slider editor — an ordered list of slides (image + heading +
// subheading + button). When it has at least one slide the public hero rotates
// through them automatically; empty means the single hero fields are used.
// ---------------------------------------------------------------------------
function SlidesEditor({ value, onChange }) {
  const slides = Array.isArray(value) ? value : [];
  const set = (i, key, v) => onChange(slides.map((s, j) => (j === i ? { ...s, [key]: v } : s)));
  const add = () => onChange([...slides, { image: "", heading: "", subheading: "", ctaLabel: "", ctaLink: "" }]);
  const remove = (i) => onChange(slides.filter((_, j) => j !== i));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= slides.length) return;
    const next = [...slides];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {slides.length === 0 && <p className="text-sm text-muted-foreground">No slides yet — the single hero fields above will be shown. Add a slide to turn on the hero slider.</p>}
      {slides.map((s, i) => (
        <div key={i} className="rounded-lg border bg-muted/30 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Slide {i + 1}</span>
            <div className="flex gap-1">
              <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, -1)} title="Move up"><ArrowUp className="h-4 w-4" /></Button>
              <Button type="button" variant="ghost" size="icon" disabled={i === slides.length - 1} onClick={() => move(i, 1)} title="Move down"><ArrowDown className="h-4 w-4" /></Button>
              <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)} title="Remove slide"><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          </div>
          <FormField label="Slide image"><ImageUploader value={s.image || ""} onChange={(url) => set(i, "image", url)} folder="landing" label="slide image" /></FormField>
          <div className="grid sm:grid-cols-2 gap-3">
            <FormField label="Heading" className="sm:col-span-2"><Input value={s.heading || ""} onChange={(e) => set(i, "heading", e.target.value)} /></FormField>
            <FormField label="Subheading" className="sm:col-span-2"><Textarea rows={2} value={s.subheading || ""} onChange={(e) => set(i, "subheading", e.target.value)} /></FormField>
            <FormField label="Button label"><Input value={s.ctaLabel || ""} onChange={(e) => set(i, "ctaLabel", e.target.value)} /></FormField>
            <FormField label="Button link"><Input value={s.ctaLink || ""} onChange={(e) => set(i, "ctaLink", e.target.value)} /></FormField>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add}><Plus className="h-4 w-4" /> Add slide</Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Footer & Contact editor. The public website's footer, contact details and
// WhatsApp number live on the organization profile (org.footer / org.whatsapp
// …). It is exposed here, inside the Website CMS, so the whole landing page —
// including its footer and contact block — can be edited from one place.
// ---------------------------------------------------------------------------
const ORG_EMPTY = {
  address: "", phone: "", email: "", website: "", whatsapp: "", hotline: "",
  footer: { aboutText: "", copyright: "", showSocial: true, quickLinks: [] },
};

function FooterContactEditor() {
  const toast = useToast();
  const [form, setForm] = useState(ORG_EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.organization.get()
      .then((res) => {
        const o = res.organization || {};
        setForm({
          address: o.address || "", phone: o.phone || "", email: o.email || "",
          website: o.website || "", whatsapp: o.whatsapp || "", hotline: o.hotline || "",
          footer: { ...ORG_EMPTY.footer, ...(o.footer || {}), quickLinks: o.footer?.quickLinks || [] },
        });
      })
      .catch(() => toast.error("Could not load the footer & contact details."))
      .finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setFooter = (k, v) => setForm((f) => ({ ...f, footer: { ...f.footer, [k]: v } }));
  const setQuickLink = (i, k, v) => setForm((f) => ({ ...f, footer: { ...f.footer, quickLinks: f.footer.quickLinks.map((l, j) => (j === i ? { ...l, [k]: v } : l)) } }));
  const addQuickLink = () => setForm((f) => ({ ...f, footer: { ...f.footer, quickLinks: [...f.footer.quickLinks, { label: "", link: "" }] } }));
  const removeQuickLink = (i) => setForm((f) => ({ ...f, footer: { ...f.footer, quickLinks: f.footer.quickLinks.filter((_, j) => j !== i) } }));

  const save = async () => {
    setSaving(true);
    try {
      await api.organization.update({
        address: form.address, phone: form.phone, email: form.email, website: form.website,
        whatsapp: form.whatsapp, hotline: form.hotline, footer: form.footer,
      });
      toast.success("Footer & contact details saved — the public site updates immediately.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the footer & contact details.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading footer & contact…" />;

  return (
    <SectionCard
      title="Footer & Contact"
      description="The contact block and footer shown on every landing page — add, edit or remove each field and quick link."
      actions={<Button onClick={save} disabled={saving}><span>{saving ? "Saving…" : "Save changes"}</span></Button>}
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <FormField label="Address" className="sm:col-span-2"><Input value={form.address} onChange={(e) => set("address", e.target.value)} /></FormField>
        <FormField label="Phone"><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></FormField>
        <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></FormField>
        <FormField label="WhatsApp number" hint="Digits only, e.g. 8801712345678 — powers the green WhatsApp chat button."><Input value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} /></FormField>
        <FormField label="Hotline"><Input value={form.hotline} onChange={(e) => set("hotline", e.target.value)} /></FormField>
        <FormField label="Website" className="sm:col-span-2"><Input value={form.website} onChange={(e) => set("website", e.target.value)} /></FormField>
      </div>

      <div className="mt-6 border-t pt-6 grid sm:grid-cols-2 gap-4">
        <FormField label="Footer about text" className="sm:col-span-2">
          <Textarea rows={3} value={form.footer.aboutText} onChange={(e) => setFooter("aboutText", e.target.value)} />
        </FormField>
        <FormField label="Copyright line" className="sm:col-span-2">
          <Input value={form.footer.copyright} onChange={(e) => setFooter("copyright", e.target.value)} placeholder="© 2026 GBSKS. All rights reserved." />
        </FormField>
        <label className="flex items-center gap-2 h-9 sm:col-span-2">
          <input type="checkbox" className="h-4 w-4" checked={form.footer.showSocial !== false} onChange={(e) => setFooter("showSocial", e.target.checked)} />
          <span className="text-sm">Show social icons in the footer</span>
        </label>
      </div>

      <div className="mt-6 border-t pt-6">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Quick links</div>
        <div className="space-y-2">
          {form.footer.quickLinks.length === 0 && <p className="text-xs text-muted-foreground">No quick links yet — add one below.</p>}
          {form.footer.quickLinks.map((l, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input value={l.label} onChange={(e) => setQuickLink(i, "label", e.target.value)} placeholder="Label" />
              <Input value={l.link} onChange={(e) => setQuickLink(i, "link", e.target.value)} placeholder="/site/courses" />
              <Button type="button" variant="ghost" size="icon" onClick={() => removeQuickLink(i)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addQuickLink}><Plus className="h-4 w-4" /> Add quick link</Button>
        </div>
      </div>
    </SectionCard>
  );
}

export default function CmsPage({ projectSlug = "" } = {}) {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const slugParam = searchParams.get("slug") || "";
  const [tab, setTab] = useState("pages");
  const config = RESOURCES[tab];
  const isFooterTab = tab === "footercontact";
  // When a projectSlug is supplied the editor is locked to that ONE landing
  // page (PHCTP = "training") so the PHCTP Project Super Admin edits only their
  // OWN page — never another project's.
  const scopedPages = Boolean(projectSlug);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState(slugParam);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const firstTabRun = useRef(true);
  const lastSlug = useRef(slugParam);

  const load = () => {
    if (!config) { setLoading(false); return; }
    setLoading(true);
    const lockToPage = scopedPages && tab === "pages";
    const params = lockToPage ? { page: 1, limit: 100 } : { page, limit: 10, q: q || undefined };
    config.resource().list(params)
      .then((res) => {
        const items = lockToPage ? (res.items || []).filter((r) => r.slug === projectSlug) : (res.items || []);
        setRows(items);
        setMeta(lockToPage
          ? { page: 1, pages: 1, total: items.length }
          : { page: res.page || 1, pages: res.pages || 1, total: res.total || 0 });
      })
      .catch(() => toast.error(`Could not load ${config.label.toLowerCase()}.`))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (firstTabRun.current) { firstTabRun.current = false; return; }
    setPage(1);
    setQ("");
  }, [tab]);
  useEffect(load, [tab, page, reloadKey]);

  // Deep link from the sidebar (e.g. /core/cms?slug=home) — open the Pages tab
  // pre-filtered to that landing page.
  useEffect(() => {
    if (lastSlug.current === slugParam) return;
    lastSlug.current = slugParam;
    setTab("pages");
    setQ(slugParam);
    setPage(1);
    setReloadKey((k) => k + 1);
  }, [slugParam]);

  const openCreate = () => {
    const blank = {};
    config.fields.forEach((f) => {
      blank[f.name] = f.type === "checkbox" ? true : f.type === "number" ? 0 : (f.type === "sections" || f.type === "slides" || f.type === "multiselect") ? [] : "";
    });
    setForm(blank);
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (row) => {
    const filled = {};
    config.fields.forEach((f) => {
      const v = getPath(row, f.name);
      if (f.type === "json") filled[f.name] = v ? JSON.stringify(v, null, 2) : "";
      else if (f.type === "sections" || f.type === "slides") filled[f.name] = Array.isArray(v) ? clone(v) : [];
      else if (f.type === "multiselect") filled[f.name] = Array.isArray(v) ? [...v] : [];
      else if (f.type === "checkbox") filled[f.name] = v !== false;
      else filled[f.name] = v ?? "";
    });
    setForm(filled);
    setEditing(row);
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    let payload = {};
    for (const f of config.fields) {
      let value = form[f.name];
      if (f.type === "json") {
        if (value && value.trim()) {
          try { value = JSON.parse(value); }
          catch { toast.error(`"${f.label}" must be valid JSON.`); return; }
        } else value = [];
      } else if (f.type === "sections" || f.type === "slides") {
        value = Array.isArray(value) ? value : [];
      }
      payload = setPath(payload, f.name, value);
    }
    setSaving(true);
    try {
      if (editing) { await config.resource().update(editing._id, payload); toast.success("Saved."); }
      else { await config.resource().create(payload); toast.success("Created."); }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm("Deactivate this item?")) return;
    try { await config.resource().remove(row._id); toast.success("Deactivated."); load(); }
    catch { toast.error("Could not deactivate."); }
  };

  const columns = [
    ...(config?.columns || []),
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
        title={scopedPages ? "PHCTP Landing Page CMS" : "Website CMS"}
        subtitle={scopedPages ? "Edit the PHCTP landing page — hero banner, courses showcase, gallery, notices, contact and footer. Changes go live immediately" : "Edit the Main, PHCTP and Primary Health Care landing pages — changes go live immediately"}
        actions={config && !(scopedPages && tab === "pages") ? <Button onClick={openCreate}><Plus className="h-4 w-4" /> New {config.label.replace(/s$/, "").toLowerCase()}</Button> : undefined}
      />

      <div className="flex flex-wrap gap-1 mb-4 border-b">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      {isFooterTab ? (
        <FooterContactEditor />
      ) : (
      <SectionCard bodyClassName="p-0">
        <div className="p-4 border-b">
          <SearchBar value={q} onChange={setQ} placeholder={`Search ${config.label.toLowerCase()}…`} onSubmit={() => { setPage(1); load(); }} />
        </div>
        <div className="p-4">
          <DataTable columns={columns} rows={rows} loading={loading} />
          {!(scopedPages && tab === "pages") && <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPage={setPage} />}
        </div>
      </SectionCard>
      )}

      <Modal
        open={!isFooterTab && open}
        onClose={() => setOpen(false)}
        title={`${editing ? "Edit" : "New"} ${config?.label.replace(/s$/, "").toLowerCase() || ""}`}
        size="xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </>
        }
      >
        <form onSubmit={save} className="grid sm:grid-cols-2 gap-4">
          {(config?.fields || []).map((f) => (
            <FormField key={f.name} label={f.label} required={f.required} hint={f.hint} className={f.span === 2 ? "sm:col-span-2" : ""}>
              {f.type === "textarea" ? (
                <Textarea value={form[f.name] ?? ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} rows={4} />
              ) : f.type === "sections" ? (
                <SectionsEditor value={form[f.name]} onChange={(v) => setForm({ ...form, [f.name]: v })} />
              ) : f.type === "slides" ? (
                <SlidesEditor value={form[f.name]} onChange={(v) => setForm({ ...form, [f.name]: v })} />
              ) : f.type === "image" ? (
                <ImageUploader value={form[f.name] ?? ""} onChange={(url) => setForm({ ...form, [f.name]: url })} folder="landing" label={f.label} />
              ) : f.type === "json" ? (
                <Textarea value={form[f.name] ?? ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} rows={8} className="font-mono text-xs" />
              ) : f.type === "select" ? (
                <Select value={form[f.name] ?? ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}>
                  <option value="">Select…</option>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              ) : f.type === "checkbox" ? (
                <label className="flex items-center gap-2 h-9">
                  <input type="checkbox" className="h-4 w-4" checked={!!form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.checked })} />
                  <span className="text-sm">Enabled</span>
                </label>
              ) : f.type === "multiselect" ? (
                <div className="flex flex-wrap gap-2">
                  {f.options.map((o) => {
                    const arr = Array.isArray(form[f.name]) ? form[f.name] : [];
                    const checked = arr.includes(o.value);
                    return (
                      <label key={o.value} className={cn("flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm cursor-pointer", checked && "border-primary bg-primary/5")}>
                        <input
                          type="checkbox"
                          className="h-3.5 w-3.5"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked ? [...arr, o.value] : arr.filter((v) => v !== o.value);
                            setForm({ ...form, [f.name]: next });
                          }}
                        />
                        {o.label}
                      </label>
                    );
                  })}
                </div>
              ) : (
                <Input
                  type={f.type === "number" ? "number" : "text"}
                  value={form[f.name] ?? ""}
                  onChange={(e) => setForm({ ...form, [f.name]: f.type === "number" ? Number(e.target.value) : e.target.value })}
                />
              )}
            </FormField>
          ))}
        </form>
      </Modal>
    </div>
  );
}
