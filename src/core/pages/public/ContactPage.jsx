import { useEffect, useState } from "react";
import { Phone, PhoneCall, Mail, MapPin, Send, CheckCircle2, Globe, MessageCircle, Building2, Clock, Navigation } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Loading, FormField, Select, Textarea, useToast } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Contact page — the org's live contact details (Address, Phone, Email,
// WhatsApp, Hotline, Website, Map link, Office hours — all synced from the CMS
// "Contact Page" tab) rendered as styled contact cards, alongside a message
// form and branch finder.
// ---------------------------------------------------------------------------

const empty = { name: "", email: "", phone: "", subject: "", message: "", branchId: "" };

// Normalize any stored phone shape to a wa.me international link. Bangladesh
// numbers (10 digits / leading 0) are promoted to the 880 country code.
const digits = (value) => String(value || "").replace(/[^\d]/g, "");
const waHref = (value) => {
  const d = digits(value);
  if (!d) return "";
  if (d.startsWith("880")) return `https://wa.me/${d}`;
  if (d.startsWith("0")) return `https://wa.me/880${d.slice(1)}`;
  if (d.length === 10) return `https://wa.me/880${d}`;
  return `https://wa.me/${d}`;
};

// ---------------------------------------------------------------------------
// Google Maps. A saved map URL (org.mapLink / mapUrl / googleMapUrl) is usually an
// EMBED url: it is kept for the <iframe>, but opening it in a new tab shows "The
// Google Maps Embed API must be used in an iframe". So every clickable Location /
// Directions link is a normal https://www.google.com/maps/search/?api=1&query=…
// URL built from the organization name + address.
// ---------------------------------------------------------------------------
const savedMapUrl = (org) => String(org.mapLink || org.mapUrl || org.googleMapUrl || "").trim();
const mapQuery = (org) => [org.name || org.shortName, org.address].filter(Boolean).join(", ").trim();
const isEmbedMapUrl = (u) => /google\.[a-z.]+\/maps\/embed/i.test(u) || /[?&]output=embed/i.test(u) || /[?&]pb=/i.test(u);
const isBareGoogleUrl = (u) => { try { const x = new URL(u); return /(^|\.)google\.[a-z.]+$/i.test(x.hostname) && !/^\/maps/i.test(x.pathname); } catch { return false; } };
const mapsDirectionsUrl = (org) => {
  const saved = savedMapUrl(org);
  const q = mapQuery(org);
  const fromQuery = q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : "";
  if (saved) {
    const url = /^https?:\/\//i.test(saved) ? saved : `https://${saved}`;
    if (!isEmbedMapUrl(url) && !isBareGoogleUrl(url)) return url;
    if (fromQuery) return fromQuery;
    try { const p = new URL(url).searchParams.get("q"); if (p) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p)}`; } catch { /* ignore */ }
    return "https://www.google.com/maps";
  }
  return fromQuery;
};
// <iframe> source: the saved embed URL when there is one, otherwise a keyless embed of the address.
const mapEmbedSrc = (org) => {
  const saved = savedMapUrl(org);
  if (saved) {
    const url = /^https?:\/\//i.test(saved) ? saved : `https://${saved}`;
    if (isEmbedMapUrl(url)) return url;
  }
  const q = mapQuery(org);
  return q ? `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed` : "";
};

export default function ContactPage() {
  const { org: orgCtx, phone: fmtPhone } = useOrgConfig();
  // The org profile may be empty/null on a cold load — never let it crash.
  const org = orgCtx || {};
  const toast = useToast();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    pub.get("/branches")
      .then(({ data }) => setBranches(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.message) { toast.error("Name and message are required."); return; }
    setSaving(true);
    try {
      const { data } = await pub.post("/contact", { ...form, branchId: form.branchId || null });
      setDone(true);
      setForm(empty);
      toast.success(data?.message || "Message sent.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not send the message. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading contact details…" />;

  // Build the contact cards from the CMS org profile. Anything the Super Admin
  // leaves blank is simply not shown, so the page always mirrors the CMS.
  const wa = waHref(org.whatsapp || org.hotline || org.phone);
  const mapHref = mapsDirectionsUrl(org);
  const mapEmbed = mapEmbedSrc(org);
  const cards = [
    org.address && { key: "address", icon: MapPin, label: "Address", value: org.address },
    org.phone && { key: "phone", icon: Phone, label: "Phone", value: fmtPhone(org.phone), href: `tel:${digits(org.phone)}` },
    org.hotline && { key: "hotline", icon: PhoneCall, label: "Hotline", value: org.hotline, href: `tel:${digits(org.hotline)}` },
    org.email && { key: "email", icon: Mail, label: "Email", value: org.email, href: `mailto:${org.email}` },
    (org.whatsapp || org.hotline) && { key: "whatsapp", icon: MessageCircle, label: "WhatsApp", value: org.whatsapp || org.hotline, href: wa },
    org.website && { key: "website", icon: Globe, label: "Website", value: org.website, href: /^https?:/i.test(org.website) ? org.website : `https://${org.website}` },
    org.officeHours && { key: "hours", icon: Clock, label: "Office hours", value: org.officeHours },
    mapHref && { key: "map", icon: Navigation, label: "Location", value: "Open in Google Maps", href: mapHref },
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold brand-heading">Contact Us</h1>
        <p className="text-muted-foreground mt-1">We'd love to hear from you — reach us or drop a message below.</p>
      </div>

      {/* Contact detail cards — always in sync with the CMS Contact Page tab. */}
      {cards.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-10">
          {cards.map((c) => {
            const body = (
              <Card className="p-5 h-full flex items-start gap-4">
                <div className="h-11 w-11 shrink-0 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                  <c.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{c.label}</div>
                  <div className="font-medium break-words mt-0.5">{c.value}</div>
                </div>
              </Card>
            );
            return c.href
              ? <a key={c.key} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="block hover:opacity-95">{body}</a>
              : <div key={c.key}>{body}</div>;
          })}
        </div>
      )}

      {mapEmbed && (
        <Card className="mb-10 overflow-hidden p-0">
          <iframe
            title={`${org.name || "Our"} location map`}
            src={mapEmbed}
            className="h-72 w-full border-0 bg-muted"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><Building2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> {org.name || "Head Office"}</h3>
            <p className="text-sm text-muted-foreground">Our head office is ready to help with any question about our schools, training centre, or health care programme.</p>
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            )}
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold mb-2">Branches</h3>
            <p className="text-sm text-muted-foreground">Prefer to visit in person? Use our branch locator to find the office nearest to you.</p>
            <Button asChild variant="outline" size="sm" className="mt-3"><a href="/site/branches">Find a branch</a></Button>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="p-6">
            {done ? (
              <div className="text-center py-10">
                <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="text-xl font-semibold">Message received</h2>
                <p className="text-muted-foreground mt-1">Thank you for reaching out. Our team will get back to you soon.</p>
                <Button variant="outline" className="mt-5" onClick={() => setDone(false)}>Send another message</Button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></FormField>
                  <FormField label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" /></FormField>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></FormField>
                  <FormField label="Branch (optional)">
                    <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                      <option value="">Select a branch</option>
                      {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
                    </Select>
                  </FormField>
                </div>
                <FormField label="Subject"><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="How can we help?" /></FormField>
                <FormField label="Message" required><Textarea rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Write your message…" /></FormField>
                <Button type="submit" disabled={saving}><Send className="h-4 w-4" /> {saving ? "Sending…" : "Send message"}</Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
