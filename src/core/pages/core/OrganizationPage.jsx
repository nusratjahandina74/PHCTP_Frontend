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
// Website Theme Colors. Three colours (top bar / navbar / footer) saved on the
// organization profile as topBarColor, navbarColor and footerColor. The public
// site (PublicLayout.jsx) reads them live and picks readable text automatically.
// ---------------------------------------------------------------------------
const THEME_DEFAULTS = { topBarColor: "#ffffff", navbarColor: "#047857", footerColor: "#065f46" };
const THEME_FAMILIES = [
  { name: "Emerald Green", tint: "#ecfdf5", navbar: "#047857", footer: "#065f46" },
  { name: "Teal", tint: "#f0fdfa", navbar: "#0f766e", footer: "#115e59" },
  { name: "Royal Blue", tint: "#eff6ff", navbar: "#1d4ed8", footer: "#1e40af" },
  { name: "Indigo", tint: "#eef2ff", navbar: "#4338ca", footer: "#3730a3" },
  { name: "Forest Green", tint: "#f0fdf4", navbar: "#166534", footer: "#14532d" },
];
const THEME_PRESETS = {
  topBarColor: [{ name: "White", color: "#ffffff" }, ...THEME_FAMILIES.map((f) => ({ name: f.name, color: f.tint }))],
  navbarColor: THEME_FAMILIES.map((f) => ({ name: f.name, color: f.navbar })),
  footerColor: THEME_FAMILIES.map((f) => ({ name: f.name, color: f.footer })),
};
const hexOr = (v, fallback) => (/^#[0-9a-f]{6}$/i.test(String(v || "").trim()) ? String(v).trim().toLowerCase() : fallback);
const isLightHex = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 >= 160;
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

function ThemeColorFields({ value, onChange }) {
  const top = hexOr(value.topBarColor, THEME_DEFAULTS.topBarColor);
  const nav = hexOr(value.navbarColor, THEME_DEFAULTS.navbarColor);
  const foot = hexOr(value.footerColor, THEME_DEFAULTS.footerColor);
  const txt = (hex) => (isLightHex(hex) ? "#0f172a" : "#ffffff");
  const set = (k) => (v) => onChange({ [k]: v });
  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Quick themes (sets all three colours)</div>
        <div className="flex flex-wrap gap-2">
          {THEME_FAMILIES.map((f) => (
            <button
              key={f.name}
              type="button"
              onClick={() => onChange({ topBarColor: "#ffffff", navbarColor: f.navbar, footerColor: f.footer })}
              className="inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-accent"
            >
              <span className="flex overflow-hidden rounded-full border border-black/20">
                <span className="h-4 w-4" style={{ backgroundColor: f.navbar }} />
                <span className="h-4 w-4" style={{ backgroundColor: f.footer }} />
              </span>
              {f.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <ThemeColorRow label="Top Bar Background Color" hint="Phone / email / social strip. Default #ffffff." value={value.topBarColor} fallback={THEME_DEFAULTS.topBarColor} presets={THEME_PRESETS.topBarColor} onChange={set("topBarColor")} />
        <ThemeColorRow label="Navbar & Primary Theme Color" hint="Sticky header. Default #047857." value={value.navbarColor} fallback={THEME_DEFAULTS.navbarColor} presets={THEME_PRESETS.navbarColor} onChange={set("navbarColor")} />
        <ThemeColorRow label="Footer Background Color" hint="Site footer. Default #065f46." value={value.footerColor} fallback={THEME_DEFAULTS.footerColor} presets={THEME_PRESETS.footerColor} onChange={set("footerColor")} />
      </div>

      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Live preview</div>
        <div className="overflow-hidden rounded-lg border text-xs">
          <div className="flex justify-between px-3 py-1.5" style={{ backgroundColor: top, color: isLightHex(top) ? "#334155" : "#ffffff", borderBottom: isLightHex(top) ? "1px solid #e2e8f0" : "none" }}>
            <span>+880 1700-000000</span><span>info@example.org</span>
          </div>
          <div className="flex items-center gap-4 px-3 py-3 font-semibold" style={{ backgroundColor: nav, color: txt(nav) }}>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/25">●</span>
            <span>Home</span><span className="font-normal opacity-90">Programmes</span><span className="font-normal opacity-90">About</span><span className="font-normal opacity-90">Contact</span>
          </div>
          <div className="px-3 py-6 text-muted-foreground bg-muted/40">Page content…</div>
          <div className="px-3 py-4" style={{ backgroundColor: foot, color: txt(foot) }}>Footer — about text, quick links, contact</div>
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
    bkashNumber: "", nagadNumber: "", bankDetails: "",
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
          topBarColor: hexOr(o.topBarColor, THEME_DEFAULTS.topBarColor),
          navbarColor: hexOr(o.navbarColor, THEME_DEFAULTS.navbarColor),
          footerColor: hexOr(o.footerColor, THEME_DEFAULTS.footerColor),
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
        topBarColor: hexOr(form.topBarColor, THEME_DEFAULTS.topBarColor),
        navbarColor: hexOr(form.navbarColor, THEME_DEFAULTS.navbarColor),
        footerColor: hexOr(form.footerColor, THEME_DEFAULTS.footerColor),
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
          <SectionCard title="Website Theme Colors" description="Exact colours of the public top bar, navbar and footer — text colour adjusts automatically. Applies instantly on the public site after saving.">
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
          <SectionCard title="Payment settings" description="Control which donation methods the public Donate page offers">
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="flex items-center gap-2 h-9">
                <input type="checkbox" className="h-4 w-4" checked={!!form.paymentSettings.aamarpayEnabled} onChange={(e) => setPayment("aamarpayEnabled", e.target.checked)} />
                <span className="text-sm">Enable aamarPay (Sandbox/Live)</span>
              </label>
              <label className="flex items-center gap-2 h-9">
                <input type="checkbox" className="h-4 w-4" checked={!!form.paymentSettings.manualPaymentEnabled} onChange={(e) => setPayment("manualPaymentEnabled", e.target.checked)} />
                <span className="text-sm">Enable manual (bKash / Nagad / Bank)</span>
              </label>
              <FormField label="bKash number"><Input value={form.paymentSettings.bkashNumber} onChange={(e) => setPayment("bkashNumber", e.target.value)} /></FormField>
              <FormField label="Nagad number"><Input value={form.paymentSettings.nagadNumber} onChange={(e) => setPayment("nagadNumber", e.target.value)} /></FormField>
              <FormField label="Bank details" className="sm:col-span-2">
                <Textarea rows={3} value={form.paymentSettings.bankDetails} onChange={(e) => setPayment("bankDetails", e.target.value)} placeholder="Bank name, account name, account no., branch, routing no." />
              </FormField>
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
