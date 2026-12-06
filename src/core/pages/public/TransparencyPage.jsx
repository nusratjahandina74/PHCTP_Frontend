import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Heart, FileText, Building2, Lock, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Loading } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { Section, CmsSection } from "./HomePage.jsx";

// ---------------------------------------------------------------------------
// Transparency & accountability page. Every figure and block is live:
//   • the org profile + donation causes + an optional CMS page ("transparency")
//     are read from the public API;
//   • the Super Admin can author additional blocks for this page from the
//     Website CMS (slug: "transparency").
// ---------------------------------------------------------------------------

const PRINCIPLES = [
  { icon: FileText, title: "Open reporting", text: "We publish how every donation and grant is spent, branch by branch." },
  { icon: Lock, title: "Accountable funds", text: "Donations are ring-fenced for the cause they support — nothing is diverted." },
  { icon: ShieldCheck, title: "Independent audits", text: "Our accounts are reviewed regularly and available to donors on request." },
  { icon: Building2, title: "Community first", text: "Local committees help decide how our programmes serve each community." },
];

export default function TransparencyPage() {
  const { money } = useOrgConfig();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([
      pub.get("/organization").then((r) => r.data?.organization || {}).catch(() => ({})),
      pub.get("/causes").then((r) => r.data?.items || []).catch(() => []),
      pub.get("/pages/transparency").then((r) => r.data?.page || null).catch(() => null),
    ])
      .then(([organization, causes, page]) => { if (alive) setData({ organization, causes, page }); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  if (loading) return <Loading label="Loading transparency report…" />;

  const { organization: org = {}, causes = [], page } = data || {};
  const sections = [...(page?.sections || [])].filter((s) => s.isActive !== false).sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
    <div>
      {/* Navy hero */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-20">
          <Badge className="bg-emerald-600 text-white border-0 mb-4">Trust & accountability</Badge>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white">{page?.title || "Transparency & Accountability"}</h1>
          <p className="mt-3 text-slate-200 max-w-2xl">
            {page?.hero?.subheading || org.about || "Every rupee you give is treated as a trust. Here is how we stay accountable to the people we serve and to you."}
          </p>
        </div>
      </section>

      {/* Principles */}
      <Section title="How we stay accountable" subtitle="Our commitments to you">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map((p) => (
            <Card key={p.title} className="p-5">
              <div className="h-11 w-11 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-3">
                <p.icon className="h-6 w-6" />
              </div>
              <h3 className="font-semibold">{p.title}</h3>
              <p className="text-sm text-muted-foreground mt-1">{p.text}</p>
            </Card>
          ))}
        </div>
      </Section>

      {/* Where your money goes — live donation causes with progress */}
      <section className="bg-muted/40 border-y">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">Fund allocation</p>
              <h2 className="text-2xl font-bold">Where your money goes</h2>
            </div>
            <Button asChild className="bg-amber-500 text-slate-900 hover:bg-amber-400">
              <Link to="/site/donate"><Heart className="h-4 w-4" /> Donate now</Link>
            </Button>
          </div>
          {causes.length === 0 ? (
            <Card className="p-6 text-sm text-muted-foreground">Active fundraising causes will appear here.</Card>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {causes.map((c) => {
                const pct = c.targetAmount ? Math.min(100, Math.round(((c.collectedAmount || 0) / c.targetAmount) * 100)) : 0;
                return (
                  <Card key={c._id} className="p-5 flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="font-semibold">{c.title}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground flex-1">{c.description}</p>
                    <div className="mt-4">
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between text-xs mt-1.5 text-muted-foreground">
                        <span>{money(c.collectedAmount || 0)} raised</span>
                        <span>{c.targetAmount ? `of ${money(c.targetAmount)}` : `${pct}%`}</span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* CMS-authored transparency blocks (optional). */}
      {sections.map((s) => (
        <CmsSection key={s.key || s.title} section={s} org={org} money={money} />
      ))}

      {/* Contact CTA */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center">
          <h2 className="text-2xl md:text-3xl font-bold">Need our reports or audit documents?</h2>
          <p className="opacity-80 mt-2">We are happy to share our accounts and programme reports with any donor or partner.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="bg-emerald-600 text-white hover:bg-emerald-700">
              <Link to="/site/contact">Contact us <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" className="bg-amber-500 text-slate-900 hover:bg-amber-400">
              <Link to="/site/donate">Support our work</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
