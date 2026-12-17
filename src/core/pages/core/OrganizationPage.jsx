import { useEffect, useState } from "react";
import { Save, Building, Plus, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { PageHeader, SectionCard, FormField, Loading, Textarea, useToast } from "../../components/common.jsx";
import ImageUploader from "../../components/ImageUploader.jsx";
import { api } from "../../api/crud.js";

// ---------------------------------------------------------------------------
// Organization profile editor. This is the single source of truth for the
// public site header/footer AND the runtime localization defaults (currency
// symbol, phone prefix, locale) — so ৳ / BDT / +880 are editable DATA.
// ---------------------------------------------------------------------------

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

const empty = {
  name: "", shortName: "", tagline: "", about: "", logoUrl: "", faviconUrl: "",
  address: "", phone: "", email: "", website: "", registrationNo: "",
  whatsapp: "", hotline: "",
  defaultCurrency: "BDT", currencySymbol: "৳", defaultPhonePrefix: "+880",
  timezone: "Asia/Dhaka", defaultLocale: "en-GB",
  ...THEME_DEFAULTS,
  socialLinks: { facebook: "", youtube: "", twitter: "", linkedin: "" },
  footer: { aboutText: "", copyright: "", backgroundImage: "", showSocial: true, quickLinks: [] },
  paymentSettings: {
    aamarpayEnabled: true, manualPaymentEnabled: true,
    bkashNumber: "", nagadNumber: "",
    bankName: "", accountName: "", accountNumber: "", branchName: "", routingNumber: "", swiftCode: "",
    bankDetails: "",
  },
};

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

const LINKS_PER_PAGE = 4;
const ORG_TABS = [["identity", "Identity & Logos"], ["theme", "Theme Colors"], ["contact", "Contact & Payment"], ["footer", "Footer & Social"]];

export default function OrganizationPage() {
  const toast = useToast();
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState("identity");
  const [linkPage, setLinkPage] = useState(1);

  useEffect(() => {
    api.organization.get()
      .then((res) => {
        const o = res.organization || {};
        setForm({
          ...empty,
          ...o,
          socialLinks: { ...empty.socialLinks, ...(o.socialLinks || {}) },
          footer: { ...empty.footer, ...(o.footer || {}), quickLinks: o.footer?.quickLinks || [] },
          paymentSettings: { ...empty.paymentSettings, ...(o.paymentSettings || {}) },
          ...pickTheme(o),
        });
      })
      .catch(() => toast.error("Could not load the organization profile."))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    if (!form.name) { toast.error("Organization name is required."); setTab("identity"); return; }
    setSaving(true);
    try {
      await api.organization.update({
        ...form,
        ...pickTheme(form),
      });
      toast.success("Organization updated. Reload to see the new localization defaults.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading organization…" />;

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setSocial = (k, v) => setForm((f) => ({ ...f, socialLinks: { ...f.socialLinks, [k]: v } }));
  const setFooter = (k, v) => setForm((f) => ({ ...f, footer: { ...f.footer, [k]: v } }));
  const setPayment = (k, v) => setForm((f) => ({ ...f, paymentSettings: { ...f.paymentSettings, [k]: v } }));
  const setQuickLink = (i, k, v) => setForm((f) => ({ ...f, footer: { ...f.footer, quickLinks: f.footer.quickLinks.map((l, j) => (j === i ? { ...l, [k]: v } : l)) } }));
  const addQuickLink = () => setForm((f) => ({ ...f, footer: { ...f.footer, quickLinks: [...f.footer.quickLinks, { label: "", link: "" }] } }));
  const removeQuickLink = (i) => setForm((f) => ({ ...f, footer: { ...f.footer, quickLinks: f.footer.quickLinks.filter((_, j) => j !== i) } }));

  const linkPages = Math.max(1, Math.ceil(form.footer.quickLinks.length / LINKS_PER_PAGE));
  const safeLinkPage = Math.min(linkPage, linkPages);
  const linkStart = (safeLinkPage - 1) * LINKS_PER_PAGE;

  return (
    <div>
      <PageHeader title="Organization Profile" subtitle="Public identity and localization defaults" />

      <div className="sticky top-0 z-20 mb-4 flex flex-wrap items-center justify-between gap-2 border-b bg-background py-2">
        <SubTabs items={ORG_TABS} value={tab} onChange={setTab} />
        <Button className="ml-auto" onClick={save} disabled={saving}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</Button>
      </div>

      {tab === "identity" && (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
          <SectionCard title="Identity" description="Shown across the website header, footer and documents">
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Organization name" required className="sm:col-span-2">
                <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
              </FormField>
              <FormField label="Short name"><Input value={form.shortName} onChange={(e) => set("shortName", e.target.value)} /></FormField>
              <FormField label="Registration no."><Input value={form.registrationNo} onChange={(e) => set("registrationNo", e.target.value)} /></FormField>
              <FormField label="Tagline" className="sm:col-span-2"><Input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} /></FormField>
              <FormField label="About" className="sm:col-span-2">
                <Textarea rows={3} value={form.about} onChange={(e) => set("about", e.target.value)} />
              </FormField>
              <FormField label="Logo"><ImageUploader value={form.logoUrl} onChange={(url) => set("logoUrl", url)} folder="logo" label="logo" /></FormField>
              <FormField label="Favicon"><ImageUploader value={form.faviconUrl} onChange={(url) => set("faviconUrl", url)} folder="logo" label="favicon" /></FormField>
            </div>
          </SectionCard>
          </div>
          <div className="space-y-4">
          <SectionCard title="Localization" description="Drives ৳/BDT and +880 across every portal">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Currency code"><Input value={form.defaultCurrency} onChange={(e) => set("defaultCurrency", e.target.value)} /></FormField>
              <FormField label="Currency symbol"><Input value={form.currencySymbol} onChange={(e) => set("currencySymbol", e.target.value)} /></FormField>
              <FormField label="Phone prefix"><Input value={form.defaultPhonePrefix} onChange={(e) => set("defaultPhonePrefix", e.target.value)} /></FormField>
              <FormField label="Locale"><Input value={form.defaultLocale} onChange={(e) => set("defaultLocale", e.target.value)} /></FormField>
              <FormField label="Timezone"><Input value={form.timezone} onChange={(e) => set("timezone", e.target.value)} /></FormField>
            </div>
          </SectionCard>
          <SectionCard title="Preview">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
                {(form.shortName || "GB").slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="font-semibold truncate">{form.shortName || "GBSKS"}</div>
                <div className="text-xs text-muted-foreground truncate">{form.name || "Organization name"}</div>
              </div>
            </div>
            <div className="mt-4 text-sm space-y-1 text-muted-foreground">
              <p className="flex items-center gap-2"><Building className="h-4 w-4" /> {form.address || "Address"}</p>
              <p>Money example: {form.currencySymbol} 1,500</p>
              <p>Phone example: {form.defaultPhonePrefix}1712345678</p>
            </div>
          </SectionCard>
          </div>
        </div>
      )}

      {tab === "theme" && (
          <SectionCard title="Website Theme Colors" description="Every colour of the public website — top bar, navbar, footer, primary / accent and heading colours. Text colour adjusts automatically for Light and Dark Mode. Applies instantly on the public site after saving.">
            <ThemeColorFields value={form} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} />
          </SectionCard>
      )}

      {tab === "contact" && (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <SectionCard title="Contact">
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Address" className="sm:col-span-2"><Input value={form.address} onChange={(e) => set("address", e.target.value)} /></FormField>
              <FormField label="Phone"><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></FormField>
              <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></FormField>
              <FormField label="WhatsApp number" hint="Used for the green WhatsApp chat button. Any format works (+8801747947947 or 01747947947) — it is converted to 880… automatically."><Input value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="+8801747947947" /></FormField>
              <FormField label="Hotline"><Input value={form.hotline} onChange={(e) => set("hotline", e.target.value)} /></FormField>
              <FormField label="Website" className="sm:col-span-2"><Input value={form.website} onChange={(e) => set("website", e.target.value)} /></FormField>
            </div>
          </SectionCard>
          <SectionCard title="Payment settings" description="Control which donation methods the public Donate page offers and the accounts donors send money to. Changes appear instantly on the Donate page (with a Copy button).">
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="flex items-center gap-2 h-9">
                <input type="checkbox" className="h-4 w-4" checked={!!form.paymentSettings.aamarpayEnabled} onChange={(e) => setPayment("aamarpayEnabled", e.target.checked)} />
                <span className="text-sm">Enable aamarPay (Sandbox/Live)</span>
              </label>
              <label className="flex items-center gap-2 h-9">
                <input type="checkbox" className="h-4 w-4" checked={!!form.paymentSettings.manualPaymentEnabled} onChange={(e) => setPayment("manualPaymentEnabled", e.target.checked)} />
                <span className="text-sm">Enable manual (bKash / Nagad / Bank)</span>
              </label>
            </div>

            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Mobile banking</div>
              <div className="grid sm:grid-cols-2 gap-4">
                <FormField label="bKash Number" hint="Shown to donors who choose bKash. Example: 01819151895">
                  <Input value={form.paymentSettings.bkashNumber} onChange={(e) => setPayment("bkashNumber", e.target.value)} placeholder="01819151895" />
                </FormField>
                <FormField label="Nagad Number" hint="Shown to donors who choose Nagad.">
                  <Input value={form.paymentSettings.nagadNumber} onChange={(e) => setPayment("nagadNumber", e.target.value)} placeholder="01XXXXXXXXX" />
                </FormField>
              </div>
            </div>

            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Bank Account Details (local &amp; international donors)</div>
              <div className="grid sm:grid-cols-2 gap-4">
                <FormField label="Bank Name"><Input value={form.paymentSettings.bankName} onChange={(e) => setPayment("bankName", e.target.value)} placeholder="e.g. Islami Bank Bangladesh PLC" /></FormField>
                <FormField label="Account Name"><Input value={form.paymentSettings.accountName} onChange={(e) => setPayment("accountName", e.target.value)} placeholder="Account holder name" /></FormField>
                <FormField label="Account Number"><Input value={form.paymentSettings.accountNumber} onChange={(e) => setPayment("accountNumber", e.target.value)} /></FormField>
                <FormField label="Branch"><Input value={form.paymentSettings.branchName} onChange={(e) => setPayment("branchName", e.target.value)} /></FormField>
                <FormField label="Routing Number"><Input value={form.paymentSettings.routingNumber} onChange={(e) => setPayment("routingNumber", e.target.value)} /></FormField>
                <FormField label="SWIFT / BIC Code" hint="Needed by international donors (e.g. from Austria, UK, USA).">
                  <Input value={form.paymentSettings.swiftCode} onChange={(e) => setPayment("swiftCode", e.target.value.toUpperCase())} placeholder="e.g. IBBLBDDH" />
                </FormField>
                <FormField label="Additional bank notes (optional)" hint="Free text shown under the account details — IBAN, intermediary bank, reference instructions, etc." className="sm:col-span-2">
                  <Textarea rows={3} value={form.paymentSettings.bankDetails} onChange={(e) => setPayment("bankDetails", e.target.value)} placeholder="IBAN / correspondent bank / 'Please write your name in the reference'" />
                </FormField>
              </div>
            </div>
          </SectionCard>
        </div>
      )}

      {tab === "footer" && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <SectionCard title="Footer" description="Every word and link of the public website footer">
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Footer about text" className="sm:col-span-2">
                <Textarea rows={3} value={form.footer.aboutText} onChange={(e) => setFooter("aboutText", e.target.value)} />
              </FormField>
              <FormField label="Copyright line" className="sm:col-span-2">
                <Input value={form.footer.copyright} onChange={(e) => setFooter("copyright", e.target.value)} placeholder="© 2026 GBSKS. All rights reserved." />
              </FormField>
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
              <label className="flex items-center gap-2 h-9 sm:col-span-2">
                <input type="checkbox" className="h-4 w-4" checked={form.footer.showSocial !== false} onChange={(e) => setFooter("showSocial", e.target.checked)} />
                <span className="text-sm">Show social icons in the footer</span>
              </label>
            </div>
          </SectionCard>
          <div className="space-y-4">
          <SectionCard title="Quick links">
            <div>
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
          </SectionCard>
          <SectionCard title="Social links">
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Facebook"><Input value={form.socialLinks.facebook} onChange={(e) => setSocial("facebook", e.target.value)} /></FormField>
              <FormField label="YouTube"><Input value={form.socialLinks.youtube} onChange={(e) => setSocial("youtube", e.target.value)} /></FormField>
              <FormField label="Twitter / X"><Input value={form.socialLinks.twitter} onChange={(e) => setSocial("twitter", e.target.value)} /></FormField>
              <FormField label="LinkedIn"><Input value={form.socialLinks.linkedin} onChange={(e) => setSocial("linkedin", e.target.value)} /></FormField>
            </div>
          </SectionCard>
          </div>
        </div>
      )}
    </div>
  );
}
