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

const empty = {
  name: "", shortName: "", tagline: "", about: "", logoUrl: "", faviconUrl: "",
  address: "", phone: "", email: "", website: "", registrationNo: "",
  whatsapp: "", hotline: "",
  defaultCurrency: "BDT", currencySymbol: "৳", defaultPhonePrefix: "+880",
  timezone: "Asia/Dhaka", defaultLocale: "en-GB",
  socialLinks: { facebook: "", youtube: "", twitter: "", linkedin: "" },
  footer: { aboutText: "", copyright: "", backgroundImage: "", showSocial: true, quickLinks: [] },
  paymentSettings: {
    aamarpayEnabled: true, manualPaymentEnabled: true,
    bkashNumber: "", nagadNumber: "", bankDetails: "",
  },
};

export default function OrganizationPage() {
  const toast = useToast();
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
        });
      })
      .catch(() => toast.error("Could not load the organization profile."))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    if (!form.name) { toast.error("Organization name is required."); return; }
    setSaving(true);
    try {
      await api.organization.update(form);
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

  return (
    <div>
      <PageHeader
        title="Organization Profile"
        subtitle="Public identity and localization defaults"
        actions={<Button onClick={save} disabled={saving}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</Button>}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="Identity" description="Shown across the website header, footer and documents">
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Organization name" required className="sm:col-span-2">
                <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
              </FormField>
              <FormField label="Short name"><Input value={form.shortName} onChange={(e) => set("shortName", e.target.value)} /></FormField>
              <FormField label="Registration no."><Input value={form.registrationNo} onChange={(e) => set("registrationNo", e.target.value)} /></FormField>
              <FormField label="Tagline" className="sm:col-span-2"><Input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} /></FormField>
              <FormField label="About" className="sm:col-span-2">
                <Textarea rows={4} value={form.about} onChange={(e) => set("about", e.target.value)} />
              </FormField>
              <FormField label="Logo"><ImageUploader value={form.logoUrl} onChange={(url) => set("logoUrl", url)} folder="logo" label="logo" /></FormField>
              <FormField label="Favicon"><ImageUploader value={form.faviconUrl} onChange={(url) => set("faviconUrl", url)} folder="logo" label="favicon" /></FormField>
            </div>
          </SectionCard>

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
            <div className="mt-4">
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

          <SectionCard title="Social links">
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Facebook"><Input value={form.socialLinks.facebook} onChange={(e) => setSocial("facebook", e.target.value)} /></FormField>
              <FormField label="YouTube"><Input value={form.socialLinks.youtube} onChange={(e) => setSocial("youtube", e.target.value)} /></FormField>
              <FormField label="Twitter / X"><Input value={form.socialLinks.twitter} onChange={(e) => setSocial("twitter", e.target.value)} /></FormField>
              <FormField label="LinkedIn"><Input value={form.socialLinks.linkedin} onChange={(e) => setSocial("linkedin", e.target.value)} /></FormField>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Localization" description="Drives ৳/BDT and +880 across every portal">
            <div className="space-y-4">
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
    </div>
  );
}
