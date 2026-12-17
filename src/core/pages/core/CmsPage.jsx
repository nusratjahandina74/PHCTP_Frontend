import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, ChevronDown, Save } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Badge } from "../../../components/ui/badge";
import {
  PageHeader, SectionCard, DataTable, SearchBar, FormField, Modal,
  StatusBadge, Loading, Select, Textarea, useToast,
} from "../../components/common.jsx";
import ImageUploader from "../../components/ImageUploader.jsx";
import { api } from "../../api/crud.js";
import { API_BASE_URL } from "../../../api/baseUrl";

// ---------------------------------------------------------------------------
// Website CMS editor. Editable content types (pages, services, news,
// stories, gallery, …) drive the entire public site.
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

// One-click starter landing pages for the standalone project apps. Their database
// is isolated, so the Pages tab starts empty — "Create Default Landing Page" seeds
// the page below so the admin can immediately press Edit and customise it.
const DEFAULT_LANDING_PAGES = {
  training: {
    slug: "training",
    title: "PHCTP — Vocational Training",
    subtitle: "Primary Health Care And Vocational Training Project",
    hero: {
      heading: "PHCTP — Primary Health Care And Vocational Training Project",
      subheading: "Hands-on vocational training in computer, electrical, tailoring, parlour, block & batik and more — with recognised certification and employment linkage.",
      image: "",
      slides: [],
      ctaLabel: "Apply Online",
      ctaLink: "/site/admission",
    },
    sections: [
      {
        key: "about", type: "about", title: "About PHCTP", subtitle: "Skills that change lives",
        body: "PHCTP trains young people and women in practical, job-ready trades so they can earn with dignity.",
        order: 1, isActive: true,
        items: [
          { icon: "award", label: "Mission", title: "Our Mission", text: "Affordable, hands-on vocational training with recognised certification." },
          { icon: "briefcase", label: "Vision", title: "Our Vision", text: "A skilled, self-reliant community with real employment opportunities." },
        ],
      },
      { key: "courses", type: "courses", title: "Our Courses", subtitle: "Choose a trade, learn by doing", body: "", order: 2, isActive: true, items: [] },
      {
        key: "apply", type: "cta", title: "Ready to start learning?", subtitle: "Admissions are open — apply online in minutes.",
        body: "", order: 3, isActive: true, items: [{ title: "Apply Online", link: "/site/admission" }],
      },
    ],
    isPublished: true,
    order: 0,
  },
  medical: {
    slug: "medical",
    title: "PHCP — Primary Health Care",
    subtitle: "Primary Health Care Project",
    hero: {
      heading: "Primary Health Care Project",
      subheading: "Affordable OPD & IPD care, diagnostics, pharmacy and welfare discount schemes — delivered with dignity across every branch.",
      image: "",
      slides: [],
      ctaLabel: "Book Doctor Appointment",
      ctaLink: "/site/apply?type=doctor-appointment&project=medical",
    },
    sections: [
      {
        key: "about", type: "about", title: "About PHCP", subtitle: "Care that reaches everyone",
        body: "PHCP provides affordable, quality primary health care to families who need it most.",
        order: 1, isActive: true,
        items: [
          { icon: "medical", label: "Mission", title: "Our Mission", text: "Affordable OPD & IPD care with dignity for every patient." },
          { icon: "pill", label: "Vision", title: "Our Vision", text: "Healthy communities with access to trusted primary care." },
        ],
      },
      {
        key: "services", type: "services", title: "Our Services", subtitle: "Everything under one roof", body: "", order: 2, isActive: true,
        items: [
          { icon: "medical", title: "OPD & IPD Care", text: "Outpatient consultations and in-patient wards.", label: "", link: "" },
          { icon: "medical", title: "Diagnostics & Lab", text: "Affordable tests with fast, reliable reports.", label: "", link: "" },
          { icon: "pill", title: "Pharmacy", text: "Genuine medicines at fair prices.", label: "", link: "" },
          { icon: "award", title: "Welfare Discounts", text: "Special support schemes for low-income patients.", label: "", link: "" },
        ],
      },
      { key: "doctors", type: "doctors", title: "Our Doctors", subtitle: "Experienced, caring professionals", body: "", order: 3, isActive: true, items: [] },
      {
        key: "appointment", type: "cta", title: "Need to see a doctor?", subtitle: "Book an appointment online.",
        body: "", order: 4, isActive: true,
        items: [{ title: "Book Doctor Appointment", link: "/site/apply?type=doctor-appointment&project=medical" }],
      },
    ],
    isPublished: true,
    order: 0,
  },
};

// Caps enforced by the CMS (matching the public renderers).
const HERO_MAX_SLIDES = 5;       // hero background images
const ABOUT_MAX_IMAGES = 10;     // About slider images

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
      { name: "hero.slides", label: "Hero slides (banner slider)", type: "slides", span: 2, hint: "Add up to 5 background images for the auto-rotating hero banner — each with its own image, heading and button. Leave empty to use the single hero fields above." },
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
  gallery: {
    label: "Gallery", resource: () => api.cmsGallery, searchable: true,
    columns: [
      { key: "image", header: "Photo", render: (r) => (r.image ? <img src={r.image} alt="" className="h-10 w-16 rounded object-cover border" /> : <span className="text-xs text-muted-foreground">No image</span>) },
      { key: "title", header: "Heading", render: (r) => <span className="font-medium">{r.title}</span> },
      { key: "text", header: "Paragraph", render: (r) => <span className="text-muted-foreground line-clamp-2">{r.text}</span> },
      { key: "isActive", header: "Status", render: (r) => <StatusBadge status={r.isActive === false ? "inactive" : "active"} /> },
    ],
    fields: [
      { name: "image", label: "Photo", type: "image", span: 2, hint: "Uploaded to Cloudinary — shown on the gallery card and in the lightbox preview." },
      { name: "title", label: "Heading", required: true, span: 2 },
      { name: "text", label: "Paragraph", type: "textarea", span: 2 },
      { name: "order", label: "Order", type: "number" },
      { name: "isActive", label: "Active", type: "checkbox" },
    ],
  },
};

const TABS = [...Object.keys(RESOURCES), "aboutslider", "contactpage", "footer", "theme"];
const TAB_LABELS = {
  ...Object.fromEntries(Object.entries(RESOURCES).map(([k, v]) => [k, v.label])),
  aboutslider: "About & Slider",
  contactpage: "Contact Page",
  footer: "Footer",
  theme: "Theme Colors",
};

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
// Draft auto-backup. Every change typed into an editor is mirrored to
// localStorage so a Render cold-start (30-60s), an expired admin session or a
// browser crash can never lose CMS content. A draft is restored automatically
// when the editor is reopened and cleared the moment it is saved to the server.
// ---------------------------------------------------------------------------
const draftKeyOf = (scope, tab, id) => `cms-draft:${scope}:${tab}:${id || "new"}`;
const readDraft = (scope, tab, id) => {
  try {
    const raw = localStorage.getItem(draftKeyOf(scope, tab, id));
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};
const writeDraft = (scope, tab, id, value) => {
  try { localStorage.setItem(draftKeyOf(scope, tab, id), JSON.stringify(value)); } catch { /* quota / private mode */ }
};
const clearDraft = (scope, tab, id) => {
  try { localStorage.removeItem(draftKeyOf(scope, tab, id)); } catch { /* ignore */ }
};

// Fire-and-forget ping that starts Render's cold start before the first save.
const wakeCmsBackend = () => {
  try {
    fetch(`${API_BASE_URL}/health/status`, { method: "GET", cache: "no-store" }).catch(() => {});
  } catch { /* ignore */ }
};

// ---------------------------------------------------------------------------
// Structured page-sections editor (replaces the old raw-JSON textarea).
// ---------------------------------------------------------------------------

// Compact pager: Previous / page numbers / Next.
function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
      <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
      <div className="flex flex-wrap gap-1">
        <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        {nums.map((n) => (
          <Button key={n} type="button" size="sm" variant={n === page ? "default" : "outline"} onClick={() => onPage(n)}>{n}</Button>
        ))}
        <Button type="button" variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}

function SubTabs({ items, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1">
      {items.map(([key, label]) => (
        <Button key={key} type="button" size="sm" variant={value === key ? "default" : "outline"} onClick={() => onChange(key)}>{label}</Button>
      ))}
    </div>
  );
}

// Stays at the bottom of the screen so Save is always reachable.
function SaveBar({ onSave, saving }) {
  return (
    <div className="sticky bottom-0 z-20 mt-3 flex justify-end border-t bg-background py-3">
      <Button type="button" onClick={onSave} disabled={saving}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</Button>
    </div>
  );
}

const ROWS_PER_PAGE = 5;
const SLIDES_PER_PAGE = 3;
const LINKS_PER_PAGE = 4;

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
  const add = () => { if (slides.length >= HERO_MAX_SLIDES) return; onChange([...slides, { image: "", heading: "", subheading: "", ctaLabel: "", ctaLink: "" }]); };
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
      <Button type="button" variant="outline" size="sm" onClick={add} disabled={slides.length >= HERO_MAX_SLIDES}>
        <Plus className="h-4 w-4" /> Add slide {slides.length >= HERO_MAX_SLIDES ? `(max ${HERO_MAX_SLIDES})` : ""}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Contact Page editor. The contact details shown as cards on /site/contact (and
// the footer's contact column) — address, phone, email, WhatsApp (auto
// normalized to the 880… shape), hotline, website, map link and office hours.
// Stored on the organization profile.
// ---------------------------------------------------------------------------
const CONTACT_EMPTY = {
  address: "", phone: "", email: "", website: "", whatsapp: "", hotline: "",
  mapLink: "", officeHours: "",
};

function ContactPageEditor() {
  const toast = useToast();
  const [form, setForm] = useState(CONTACT_EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.organization.get()
      .then((res) => {
        const o = res?.organization || {};
        setForm({
          address: o.address || "", phone: o.phone || "", email: o.email || "",
          website: o.website || "", whatsapp: o.whatsapp || "", hotline: o.hotline || "",
          mapLink: o.mapLink || "", officeHours: o.officeHours || "",
        });
      })
      .catch(() => toast.error("Could not load the contact details."))
      .finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      // Normalize the WhatsApp number to the 880 international shape so the
      // public wa.me link always resolves (Bangladesh country code).
      const wa = String(form.whatsapp || "").replace(/[^\d]/g, "");
      const whatsapp = wa.startsWith("880") ? wa : wa.startsWith("0") ? `880${wa.slice(1)}` : wa.length === 10 ? `880${wa}` : wa;
      await api.organization.update({ ...form, whatsapp });
      set("whatsapp", whatsapp);
      toast.success("Contact details saved — the public contact page updates immediately.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the contact details.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading contact details…" />;

  return (
    <div>
    <SectionCard
      title="Contact Page"
      description="The contact cards shown on /site/contact and the footer's contact column — saved to the organization profile."
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <FormField label="Office address" className="sm:col-span-2"><Input value={form.address} onChange={(e) => set("address", e.target.value)} /></FormField>
        <FormField label="Phone"><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></FormField>
        <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></FormField>
        <FormField label="WhatsApp number" hint="Any format is accepted — it is normalized to 880XXXXXXXXXX for the wa.me link."><Input value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="8801712345678" /></FormField>
        <FormField label="Hotline"><Input value={form.hotline} onChange={(e) => set("hotline", e.target.value)} /></FormField>
        <FormField label="Website"><Input value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="https://gbsks.org" /></FormField>
        <FormField label="Map link" hint="Google Maps embed / share URL."><Input value={form.mapLink} onChange={(e) => set("mapLink", e.target.value)} placeholder="https://maps.google.com/…" /></FormField>
        <FormField label="Office hours" className="sm:col-span-2"><Input value={form.officeHours} onChange={(e) => set("officeHours", e.target.value)} placeholder="Sat–Thu, 9:00 AM – 5:00 PM" /></FormField>
      </div>
    </SectionCard>
    <SaveBar onSave={save} saving={saving} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Footer editor. The public footer's about text, quick links, social media
// links and copyright — all data on the organization profile (org.footer /
// org.socialLinks).
// ---------------------------------------------------------------------------
const FOOTER_EMPTY = {
  footer: { aboutText: "", copyright: "", backgroundImage: "", showSocial: true, quickLinks: [] },
  socialLinks: { facebook: "", youtube: "", twitter: "", linkedin: "" },
};

function FooterEditor() {
  const toast = useToast();
  const [form, setForm] = useState(FOOTER_EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [part, setPart] = useState("text");
  const [linkPage, setLinkPage] = useState(1);

  useEffect(() => {
    api.organization.get()
      .then((res) => {
        const o = res?.organization || {};
        setForm({
          footer: { ...FOOTER_EMPTY.footer, ...(o.footer || {}), quickLinks: o.footer?.quickLinks || [] },
          socialLinks: { ...FOOTER_EMPTY.socialLinks, ...(o.socialLinks || {}) },
        });
      })
      .catch(() => toast.error("Could not load the footer details."))
      .finally(() => setLoading(false));
  }, []);

  const setFooter = (k, v) => setForm((f) => ({ ...f, footer: { ...f.footer, [k]: v } }));
  const setSocial = (k, v) => setForm((f) => ({ ...f, socialLinks: { ...f.socialLinks, [k]: v } }));
  const setQuickLink = (i, k, v) => setForm((f) => ({ ...f, footer: { ...f.footer, quickLinks: f.footer.quickLinks.map((l, j) => (j === i ? { ...l, [k]: v } : l)) } }));
  const addQuickLink = () => setForm((f) => ({ ...f, footer: { ...f.footer, quickLinks: [...f.footer.quickLinks, { label: "", link: "" }] } }));
  const removeQuickLink = (i) => setForm((f) => ({ ...f, footer: { ...f.footer, quickLinks: f.footer.quickLinks.filter((_, j) => j !== i) } }));

  const save = async () => {
    setSaving(true);
    try {
      await api.organization.update({ footer: form.footer, socialLinks: form.socialLinks });
      toast.success("Footer saved — the public site updates immediately.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the footer.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading footer…" />;

  const linkPages = Math.max(1, Math.ceil(form.footer.quickLinks.length / LINKS_PER_PAGE));
  const safeLinkPage = Math.min(linkPage, linkPages);
  const linkStart = (safeLinkPage - 1) * LINKS_PER_PAGE;

  return (
    <div>
    <SectionCard
      title="Footer"
      description="The footer on every page — about text, background photo, quick links, social media links and the copyright line."
    >
      <div className="mb-4">
        <SubTabs value={part} onChange={setPart} items={[["text", "Text & background"], ["links", "Quick links"], ["social", "Social links"]]} />
      </div>
      {part === "text" && (
      <div className="grid sm:grid-cols-2 gap-4">
        <FormField label="Footer about text" className="sm:col-span-2"><Textarea rows={3} value={form.footer.aboutText} onChange={(e) => setFooter("aboutText", e.target.value)} /></FormField>
        <FormField label="Copyright line" className="sm:col-span-2"><Input value={form.footer.copyright} onChange={(e) => setFooter("copyright", e.target.value)} placeholder="© 2026 GBSKS. All rights reserved." /></FormField>
        <FormField label="Footer background image" hint="Optional photo shown softly behind the whole footer (under an emerald overlay). Upload, replace or remove it any time." className="sm:col-span-2">
          <div className="space-y-2">
            <ImageUploader value={form.footer.backgroundImage || ""} onChange={(url) => setFooter("backgroundImage", url)} folder="landing" label="footer background" />
            {form.footer.backgroundImage ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setFooter("backgroundImage", "")}>
                <Trash2 className="h-4 w-4 text-destructive" /> Remove background image
              </Button>
            ) : null}
          </div>
        </FormField>
      </div>
      )}

      {part === "links" && (
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Quick links</div>
        <div className="space-y-2">
          {form.footer.quickLinks.length === 0 && <p className="text-xs text-muted-foreground">No quick links yet — add one below.</p>}
          {form.footer.quickLinks.slice(linkStart, linkStart + LINKS_PER_PAGE).map((l, n) => {
            const i = linkStart + n;
            return (
            <div key={i} className="flex items-center gap-2">
              <Input value={l.label} onChange={(e) => setQuickLink(i, "label", e.target.value)} placeholder="Label" />
              <Input value={l.link} onChange={(e) => setQuickLink(i, "link", e.target.value)} placeholder="/site/courses" />
              <Button type="button" variant="ghost" size="icon" onClick={() => removeQuickLink(i)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          );
          })}
          <Button type="button" variant="outline" size="sm" onClick={() => { addQuickLink(); setLinkPage(Math.floor(form.footer.quickLinks.length / LINKS_PER_PAGE) + 1); }}><Plus className="h-4 w-4" /> Add quick link</Button>
          <Pager page={safeLinkPage} pages={linkPages} onPage={setLinkPage} />
        </div>
      </div>
      )}

      {part === "social" && (
      <div>
        <label className="flex items-center gap-2 mb-3">
          <input type="checkbox" className="h-4 w-4" checked={form.footer.showSocial !== false} onChange={(e) => setFooter("showSocial", e.target.checked)} />
          <span className="text-sm">Show social icons in the footer</span>
        </label>
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label="Facebook"><Input value={form.socialLinks.facebook} onChange={(e) => setSocial("facebook", e.target.value)} placeholder="https://facebook.com/…" /></FormField>
          <FormField label="YouTube"><Input value={form.socialLinks.youtube} onChange={(e) => setSocial("youtube", e.target.value)} placeholder="https://youtube.com/…" /></FormField>
          <FormField label="Twitter / X"><Input value={form.socialLinks.twitter} onChange={(e) => setSocial("twitter", e.target.value)} placeholder="https://x.com/…" /></FormField>
          <FormField label="LinkedIn"><Input value={form.socialLinks.linkedin} onChange={(e) => setSocial("linkedin", e.target.value)} placeholder="https://linkedin.com/…" /></FormField>
        </div>
      </div>
      )}
    </SectionCard>
    <SaveBar onSave={save} saving={saving} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Website Theme Colors. Seven colours saved on the organization profile:
// topBarColor, navbarColor, footerColor (layout) + primaryColor, accentColor,
// headingColor, subheadingColor (brand). The public site (PublicLayout.jsx) turns
// them into CSS custom properties (--brand-primary, --brand-accent, --brand-heading,
// --brand-subheading) and picks readable text for Light AND Dark Mode automatically.
// ---------------------------------------------------------------------------
const THEME_DEFAULTS = {
  topBarColor: "#ffffff", navbarColor: "#047857", footerColor: "#065f46",
  primaryColor: "#059669", accentColor: "#d97706", headingColor: "#0f172a", subheadingColor: "#047857",
};
const THEME_KEYS = Object.keys(THEME_DEFAULTS);
const THEME_FAMILIES = [
  { name: "Emerald Green", tint: "#ecfdf5", navbar: "#047857", footer: "#065f46", primary: "#059669", accent: "#d97706" },
  { name: "Teal", tint: "#f0fdfa", navbar: "#0f766e", footer: "#115e59", primary: "#0d9488", accent: "#e11d48" },
  { name: "Royal Blue", tint: "#eff6ff", navbar: "#1d4ed8", footer: "#1e40af", primary: "#2563eb", accent: "#f59e0b" },
  { name: "Indigo", tint: "#eef2ff", navbar: "#4338ca", footer: "#3730a3", primary: "#4f46e5", accent: "#f59e0b" },
  { name: "Forest Green", tint: "#f0fdf4", navbar: "#166534", footer: "#14532d", primary: "#16a34a", accent: "#ca8a04" },
];
const THEME_PRESETS = {
  topBarColor: [{ name: "White", color: "#ffffff" }, ...THEME_FAMILIES.map((f) => ({ name: f.name, color: f.tint }))],
  navbarColor: THEME_FAMILIES.map((f) => ({ name: f.name, color: f.navbar })),
  footerColor: THEME_FAMILIES.map((f) => ({ name: f.name, color: f.footer })),
  primaryColor: THEME_FAMILIES.map((f) => ({ name: f.name, color: f.primary })),
  accentColor: [
    { name: "Amber", color: "#d97706" }, { name: "Gold", color: "#ca8a04" }, { name: "Orange", color: "#ea580c" },
    { name: "Rose", color: "#e11d48" }, { name: "Violet", color: "#7c3aed" }, { name: "Sky", color: "#0284c7" },
  ],
  headingColor: [
    { name: "Slate (default)", color: "#0f172a" }, { name: "Deep Green", color: "#064e3b" }, { name: "Navy", color: "#1e3a8a" },
    { name: "Indigo", color: "#312e81" }, { name: "Black", color: "#111827" },
  ],
  subheadingColor: THEME_FAMILIES.map((f) => ({ name: f.name, color: f.navbar })),
};
const hexOr = (v, fallback) => (/^#[0-9a-f]{6}$/i.test(String(v || "").trim()) ? String(v).trim().toLowerCase() : fallback);
// All seven theme colours, each validated as #rrggbb (invalid values fall back to the default).
const pickTheme = (src) => Object.fromEntries(THEME_KEYS.map((k) => [k, hexOr(src?.[k], THEME_DEFAULTS[k])]));
const isLightHex = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 >= 160;
};
// ---------------------------------------------------------------------------
// Colour maths used to turn the Super-Admin colours into CSS custom properties.
// ensureContrast() nudges a colour toward white (dark surfaces) or black (light
// surfaces) only as far as needed to reach the target WCAG contrast ratio, so a
// chosen brand colour stays readable in BOTH Light and Dark Mode.
// ---------------------------------------------------------------------------
const LIGHT_BG = "#ffffff";
const DARK_BG = "#020817"; // the page background in Dark Mode (hsl 222 84% 5%)
const hexToRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbToHex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
const lum = (h) => {
  const [r, g, b] = hexToRgb(h).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
const mix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
const ensureContrast = (hex, bg, min = 4.5) => {
  if (contrast(hex, bg) >= min) return hex;
  const target = lum(bg) < 0.4 ? "#ffffff" : "#000000";
  for (let t = 0.04; t <= 1.0001; t += 0.04) { const c = mix(hex, target, t); if (contrast(c, bg) >= min) return c; }
  return target;
};
const readableOn = (hex) => (contrast(hex, "#ffffff") >= contrast(hex, "#0f172a") ? "#ffffff" : "#0f172a");
// Heading / sub-heading colour for the active theme. Light Mode: darkened until it
// reaches `min` contrast on white. Dark Mode: a near-black "ink" colour becomes
// near-white; any other colour is lightened until it reaches `min` on the dark page.
const inkFor = (hex, isDark, min) => {
  if (!isDark) return ensureContrast(hex, LIGHT_BG, min);
  if (lum(hex) < 0.02) return "#f8fafc"; // near-black ink (e.g. slate-900) -> near-white
  return ensureContrast(hex, DARK_BG, min);
};

function ThemeColorRow({ label, hint, value, fallback, presets, onChange }) {
  const safe = hexOr(value, fallback);
  return (
    <div className="space-y-2">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="color"
          value={safe}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className="h-9 w-12 cursor-pointer rounded-md border bg-transparent p-0.5"
        />
        <Input className="w-28 font-mono" value={value ?? ""} maxLength={7} placeholder={fallback} onChange={(e) => onChange(e.target.value)} />
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(fallback)}>Reset</Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.name}
            type="button"
            title={p.name}
            aria-label={p.name}
            onClick={() => onChange(p.color)}
            className={`h-7 w-7 rounded-full border border-black/20 ${safe === p.color ? "ring-2 ring-offset-2 ring-foreground" : ""}`}
            style={{ backgroundColor: p.color }}
          />
        ))}
      </div>
    </div>
  );
}

// Mini copy of the public site (top bar, navbar, heading, buttons, footer) in Light or Dark Mode.
function ThemePreview({ v, dark }) {
  const pageBg = dark ? DARK_BG : "#ffffff";
  const body = dark ? "#cbd5e1" : "#475569";
  const head = inkFor(v.headingColor, dark, 7);
  const sub = inkFor(v.subheadingColor, dark, 5);
  const btn = dark ? ensureContrast(v.primaryColor, DARK_BG, 3) : v.primaryColor;
  const txt = (hex) => (isLightHex(hex) ? "#0f172a" : "#ffffff");
  return (
    <div>
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{dark ? "Dark Mode" : "Light Mode"}</div>
      <div className="overflow-hidden rounded-lg border text-xs" style={{ backgroundColor: pageBg, borderColor: dark ? "#1e293b" : "#e2e8f0" }}>
        <div className="flex justify-between px-3 py-1.5 font-medium" style={{ backgroundColor: v.topBarColor, color: isLightHex(v.topBarColor) ? "#1e293b" : "#ffffff", borderBottom: isLightHex(v.topBarColor) ? "1px solid #e2e8f0" : "none" }}>
          <span>+880 1700-000000</span><span>info@example.org</span>
        </div>
        <div className="flex items-center gap-3 px-3 py-2.5 font-semibold" style={{ backgroundColor: v.navbarColor, color: txt(v.navbarColor) }}>
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/25">●</span>
          <span style={{ boxShadow: `inset 0 -3px 0 ${v.accentColor}` }}>Home</span>
          <span className="font-normal opacity-90">About</span><span className="font-normal opacity-90">Contact</span>
          <span className="ml-auto rounded px-2 py-1" style={{ backgroundColor: v.accentColor, color: readableOn(v.accentColor) }}>Login</span>
        </div>
        <div className="space-y-1.5 px-3 py-4">
          <div className="font-semibold" style={{ color: sub }}>Who we are</div>
          <div className="text-base font-bold" style={{ color: head }}>Section heading</div>
          <div style={{ color: body }}>Body text stays readable on this background.</div>
          <div className="flex items-center gap-2 pt-1">
            <span className="rounded-md px-3 py-1.5 font-semibold" style={{ backgroundColor: btn, color: readableOn(btn) }}>Primary button</span>
            <span className="rounded-full px-2.5 py-1 font-semibold" style={{ backgroundColor: v.accentColor, color: readableOn(v.accentColor) }}>Badge</span>
          </div>
        </div>
        <div className="px-3 py-3" style={{ backgroundColor: v.footerColor, color: txt(v.footerColor) }}>Footer — about text, quick links, contact</div>
      </div>
    </div>
  );
}

function ThemeColorFields({ value, onChange }) {
  const v = pickTheme(value);
  const set = (k) => (val) => onChange({ [k]: val });
  const row = (key, label, hint) => (
    <ThemeColorRow label={label} hint={hint} value={value[key]} fallback={THEME_DEFAULTS[key]} presets={THEME_PRESETS[key]} onChange={set(key)} />
  );
  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Quick themes (sets all seven colours)</div>
        <div className="flex flex-wrap gap-2">
          {THEME_FAMILIES.map((f) => (
            <button
              key={f.name}
              type="button"
              onClick={() => onChange({ topBarColor: "#ffffff", navbarColor: f.navbar, footerColor: f.footer, primaryColor: f.primary, accentColor: f.accent, headingColor: "#0f172a", subheadingColor: f.navbar })}
              className="inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-accent"
            >
              <span className="flex overflow-hidden rounded-full border border-black/20">
                <span className="h-4 w-4" style={{ backgroundColor: f.navbar }} />
                <span className="h-4 w-4" style={{ backgroundColor: f.primary }} />
                <span className="h-4 w-4" style={{ backgroundColor: f.accent }} />
              </span>
              {f.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Layout colours</div>
        <div className="grid gap-6 sm:grid-cols-3">
          {row("topBarColor", "Top Bar Background Color", "Phone / email / social strip. Default #ffffff (text turns dark automatically).")}
          {row("navbarColor", "Navbar Background Color", "Sticky header. Default #047857.")}
          {row("footerColor", "Footer Background Color", "Site footer. Default #065f46.")}
        </div>
      </div>

      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Brand colours</div>
        <div className="grid gap-6 sm:grid-cols-2">
          {row("primaryColor", "Primary Brand / Button / Active Color", "Primary buttons, active tabs, badges, icons and links (--brand-primary). Default #059669.")}
          {row("accentColor", "Secondary / Accent / Highlight Color", "Highlights, underlines, badges and call-to-action accents (--brand-accent). Default #d97706.")}
        </div>
      </div>

      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Heading colours</div>
        <div className="grid gap-6 sm:grid-cols-2">
          {row("headingColor", "Section Heading Color", "Main section titles (--brand-heading). Default #0f172a.")}
          {row("subheadingColor", "Subheading Accent Color", "Small labels above headings (--brand-subheading). Default #047857.")}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Smart contrast: in Dark Mode the heading becomes <span className="font-mono font-semibold" style={{ color: inkFor(v.headingColor, true, 7), backgroundColor: DARK_BG, padding: "1px 6px", borderRadius: 4 }}>{inkFor(v.headingColor, true, 7)}</span> and
          the subheading <span className="font-mono font-semibold" style={{ color: inkFor(v.subheadingColor, true, 5), backgroundColor: DARK_BG, padding: "1px 6px", borderRadius: 4 }}>{inkFor(v.subheadingColor, true, 5)}</span> automatically, so they are always readable.
        </p>
      </div>

      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Live preview</div>
        <div className="grid gap-4 lg:grid-cols-2">
          <ThemePreview v={v} dark={false} />
          <ThemePreview v={v} dark />
        </div>
      </div>
    </div>
  );
}

function ThemeColorsEditor() {
  const toast = useToast();
  const [form, setForm] = useState(THEME_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.organization.get()
      .then((res) => {
        const o = res?.organization || {};
        setForm(pickTheme(o));
      })
      .catch(() => toast.error("Could not load the theme colours."))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload = pickTheme(form);
      await api.organization.update(payload);
      setForm(payload);
      toast.success("Theme colours saved — the public site updates immediately.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the theme colours.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading theme colours…" />;

  return (
    <div>
    <SectionCard
      title="Website Theme Colors"
      description="Control every colour of the public website: top bar, navbar, footer, primary / accent colours and heading colours. Text colour adjusts automatically for Light and Dark Mode, and the public site updates immediately after saving."
    >
      <ThemeColorFields value={form} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} />
    </SectionCard>
    <SaveBar onSave={save} saving={saving} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// About & Slider editor. A singleton (one About document) holding the story,
// mission, vision, leadership message and the multi-image slider (up to 10
// images). Bound to /core/about, so saving goes live on the home page and
// /site/about immediately.
// ---------------------------------------------------------------------------
const ABOUT_EMPTY = {
  heading: "", subheading: "", story: "",
  missionTitle: "Our Mission", missionText: "",
  visionTitle: "Our Vision", visionText: "",
  leadershipName: "", leadershipTitle: "", leadershipMessage: "", leadershipPhoto: "",
  images: [],
};

function AboutEditor() {
  const toast = useToast();
  const [form, setForm] = useState(ABOUT_EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [part, setPart] = useState("story");
  const [slidePage, setSlidePage] = useState(1);

  useEffect(() => {
    api.about.get()
      .then((res) => {
        // `about` is null until the first save — fall back to an empty object so
        // the form (and its images array) always has safe defaults.
        const a = res?.about || {};
        setForm({ ...ABOUT_EMPTY, ...a, images: Array.isArray(a?.images) ? a.images.slice(0, ABOUT_MAX_IMAGES) : [] });
      })
      .catch(() => toast.error("Could not load the About content."))
      .finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setImage = (i, k, v) => setForm((f) => ({ ...f, images: f.images.map((im, j) => (j === i ? { ...im, [k]: v } : im)) }));
  const addImage = () => setForm((f) => (f.images.length >= ABOUT_MAX_IMAGES ? f : { ...f, images: [...f.images, { image: "", caption: "" }] }));
  const removeImage = (i) => setForm((f) => ({ ...f, images: f.images.filter((_, j) => j !== i) }));
  const moveImage = (i, dir) => setForm((f) => {
    const j = i + dir;
    if (j < 0 || j >= f.images.length) return f;
    const next = [...f.images];
    [next[i], next[j]] = [next[j], next[i]];
    return { ...f, images: next };
  });

  const save = async () => {
    setSaving(true);
    try {
      await api.about.update(form);
      toast.success("About & slider content saved — the public site updates immediately.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the About content.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading about content…" />;

  const slidePages = Math.max(1, Math.ceil(form.images.length / SLIDES_PER_PAGE));
  const safeSlidePage = Math.min(slidePage, slidePages);
  const slideStart = (safeSlidePage - 1) * SLIDES_PER_PAGE;
  const pageOf = (i) => Math.floor(i / SLIDES_PER_PAGE) + 1;

  return (
    <div className="space-y-3">
      <SubTabs value={part} onChange={setPart} items={[["story", "Story & mission"], ["leader", "Leadership"], ["slider", `Slider images (${form.images.length})`]]} />
      {part === "story" && (
      <SectionCard
        title="About — headings, story, mission & vision"
        description="Shown in the About section on the home page and on /site/about."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label="Heading"><Input value={form.heading} onChange={(e) => set("heading", e.target.value)} /></FormField>
          <FormField label="Subheading"><Input value={form.subheading} onChange={(e) => set("subheading", e.target.value)} /></FormField>
          <FormField label="Organization story" className="sm:col-span-2"><Textarea rows={4} value={form.story} onChange={(e) => set("story", e.target.value)} /></FormField>
          <FormField label="Mission title"><Input value={form.missionTitle} onChange={(e) => set("missionTitle", e.target.value)} /></FormField>
          <FormField label="Vision title"><Input value={form.visionTitle} onChange={(e) => set("visionTitle", e.target.value)} /></FormField>
          <FormField label="Mission text"><Textarea rows={3} value={form.missionText} onChange={(e) => set("missionText", e.target.value)} /></FormField>
          <FormField label="Vision text"><Textarea rows={3} value={form.visionText} onChange={(e) => set("visionText", e.target.value)} /></FormField>
        </div>
      </SectionCard>

      )}

      {part === "leader" && (
      <SectionCard title="Leadership message" description="A quote from the Chairman / Executive Director shown in the About section.">
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label="Photo"><ImageUploader value={form.leadershipPhoto} onChange={(url) => set("leadershipPhoto", url)} folder="landing" label="leadership photo" /></FormField>
          <div className="grid gap-4">
            <FormField label="Name"><Input value={form.leadershipName} onChange={(e) => set("leadershipName", e.target.value)} /></FormField>
            <FormField label="Title / designation"><Input value={form.leadershipTitle} onChange={(e) => set("leadershipTitle", e.target.value)} /></FormField>
          </div>
          <FormField label="Message" className="sm:col-span-2"><Textarea rows={4} value={form.leadershipMessage} onChange={(e) => set("leadershipMessage", e.target.value)} /></FormField>
        </div>
      </SectionCard>

      )}

      {part === "slider" && (
      <SectionCard
        title="About image slider"
        description={`Add, edit, reorder or delete up to ${ABOUT_MAX_IMAGES} slider images (each with an optional caption).`}
      >
        <div className="grid gap-3 md:grid-cols-3">
          {form.images.length === 0 && <p className="md:col-span-3 text-sm text-muted-foreground">No slider images yet — add one below.</p>}
          {form.images.slice(slideStart, slideStart + SLIDES_PER_PAGE).map((im, n) => {
            const i = slideStart + n;
            return (
            <div key={i} className="rounded-lg border bg-muted/30 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Image {i + 1}</span>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => { moveImage(i, -1); setSlidePage(pageOf(i - 1)); }} title="Move up"><ArrowUp className="h-4 w-4" /></Button>
                  <Button type="button" variant="ghost" size="icon" disabled={i === form.images.length - 1} onClick={() => { moveImage(i, 1); setSlidePage(pageOf(i + 1)); }} title="Move down"><ArrowDown className="h-4 w-4" /></Button>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeImage(i)} title="Remove image"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
              <ImageUploader value={im.image || ""} onChange={(url) => setImage(i, "image", url)} folder="landing" label={`slider image ${i + 1}`} />
              <FormField label="Caption"><Input value={im.caption || ""} onChange={(e) => setImage(i, "caption", e.target.value)} placeholder="Optional caption" /></FormField>
            </div>
            );
          })}
          <Button type="button" variant="outline" size="sm" className="md:col-span-3 justify-self-start" onClick={() => { addImage(); setSlidePage(pageOf(form.images.length)); }} disabled={form.images.length >= ABOUT_MAX_IMAGES}>
            <Plus className="h-4 w-4" /> Add image {form.images.length >= ABOUT_MAX_IMAGES ? `(max ${ABOUT_MAX_IMAGES})` : ""}
          </Button>
        </div>
        <Pager page={safeSlidePage} pages={slidePages} onPage={setSlidePage} />
      </SectionCard>
      )}
      <SaveBar onSave={save} saving={saving} />
    </div>
  );
}

export default function CmsPage({ projectSlug = "" } = {}) {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const slugParam = searchParams.get("slug") || "";
  const [tab, setTab] = useState("pages");
  const config = RESOURCES[tab];
  const isContactTab = tab === "contactpage";
  const isFooterTab = tab === "footer";
  const isAboutTab = tab === "aboutslider";
  const isThemeTab = tab === "theme";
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
  const [creatingDefault, setCreatingDefault] = useState(false);
  const firstTabRun = useRef(true);
  const lastSlug = useRef(slugParam);
  // Draft backup is scoped per project + tab + row so editors never collide.
  const draftScope = projectSlug || "core";

  const load = () => {
    if (!config) { setLoading(false); return; }
    setLoading(true);
    const lockToPage = scopedPages && tab === "pages";
    const params = lockToPage ? { page: 1, limit: 100 } : { page, limit: ROWS_PER_PAGE, q: q || undefined };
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

  // Warm the Render backend the moment the CMS opens (and every minute after) so
  // a cold start never blocks the user's first save. Fire-and-forget — a 401 is
  // irrelevant, the request itself is what wakes the server.
  useEffect(() => {
    wakeCmsBackend();
    const timer = setInterval(wakeCmsBackend, 60000);
    return () => clearInterval(timer);
  }, []);

  // Mirror the open editor's form to localStorage on every keystroke.
  useEffect(() => {
    if (!open || !config) return;
    writeDraft(draftScope, tab, editing?._id || "new", form);
  }, [form, open, editing, tab, config, draftScope]);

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
    const draft = readDraft(draftScope, tab, "new");
    setForm(draft || blank);
    if (draft) toast.notify("Restored your unsaved draft from this browser.");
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
    const draft = readDraft(draftScope, tab, row._id);
    setForm(draft || filled);
    if (draft) toast.notify("Restored your unsaved draft from this browser.");
    setEditing(row);
    setOpen(true);
  };

  // Manual "Save Draft" — persists the current editor to this browser only, so
  // nothing is lost even if the admin session expires or Render is still waking.
  const saveDraft = () => {
    writeDraft(draftScope, tab, editing?._id || "new", form);
    toast.success("Draft saved to this browser — safe even if the session expires.");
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
      if (editing) { await config.resource().update(editing._id, payload); toast.success("Saved."); clearDraft(draftScope, tab, editing._id); }
      else { await config.resource().create(payload); toast.success("Created."); clearDraft(draftScope, tab, "new"); }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  // 1-click starter page for an empty Pages tab (scoped project apps only).
  const createDefaultLanding = async () => {
    const template = DEFAULT_LANDING_PAGES[projectSlug];
    if (!template) { toast.error("No default landing page is defined for this project."); return; }
    setCreatingDefault(true);
    try {
      await api.cmsPages.create(JSON.parse(JSON.stringify(template)));
      toast.success("Default landing page created. Click Edit to customise the hero banner and sections.");
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create the default landing page.");
    } finally {
      setCreatingDefault(false);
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

  // If the last row on a page is deleted, step back one page.
  useEffect(() => {
    if (!loading && page > 1 && rows.length === 0) setPage(page - 1);
  }, [loading, rows.length]);

  // Fallback in case the API returns more rows than one page.
  const clientPaged = rows.length > ROWS_PER_PAGE;
  const pageCount = clientPaged ? Math.ceil(rows.length / ROWS_PER_PAGE) : meta.pages;
  const currentPage = clientPaged ? Math.min(page, pageCount) : page;
  const visibleRows = clientPaged ? rows.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE) : rows;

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

      {isAboutTab ? (
        <AboutEditor />
      ) : isContactTab ? (
        <ContactPageEditor />
      ) : isFooterTab ? (
        <FooterEditor />
      ) : isThemeTab ? (
        <ThemeColorsEditor />
      ) : (
      <SectionCard bodyClassName="p-0">
        <div className="p-4 border-b">
          <SearchBar value={q} onChange={setQ} placeholder={`Search ${config.label.toLowerCase()}…`} onSubmit={() => { setPage(1); load(); }} />
        </div>
        <div className="p-4">
          {scopedPages && tab === "pages" && !loading && rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <div>
                <h3 className="font-semibold">No landing page yet</h3>
                <p className="mt-1 text-sm text-muted-foreground max-w-md">
                  This project has its own database, so its landing page hasn&apos;t been created. Create the default page, then click Edit to customise the hero banner and sections.
                </p>
              </div>
              <Button onClick={createDefaultLanding} disabled={creatingDefault}>
                <Plus className="h-4 w-4" /> {creatingDefault ? "Creating…" : "Create Default Landing Page"}
              </Button>
            </div>
          ) : (
            <DataTable columns={columns} rows={visibleRows} loading={loading} />
          )}
          {!(scopedPages && tab === "pages") && <Pager page={currentPage} pages={pageCount} onPage={setPage} />}
        </div>
      </SectionCard>
      )}

      <Modal
        open={!isContactTab && !isFooterTab && !isAboutTab && open}
        onClose={() => setOpen(false)}
        title={`${editing ? "Edit" : "New"} ${config?.label.replace(/s$/, "").toLowerCase() || ""}`}
        size="xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="secondary" type="button" onClick={saveDraft}><Save className="h-4 w-4" /> Save Draft</Button>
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
