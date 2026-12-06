import { useEffect, useMemo, useState } from "react";
import { MapPin, Phone, Mail, Building, Search, MapPinned } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Badge } from "../../../components/ui/badge";
import { Loading, EmptyState, Select } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Branch locator — filters by programme and division, all values loaded from
// the API (divisions are derived from the live branch data).
// ---------------------------------------------------------------------------

export default function BranchesPage() {
  const { phone: fmtPhone } = useOrgConfig();
  const [branches, setBranches] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState("");
  const [division, setDivision] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    Promise.all([pub.get("/branches"), pub.get("/projects")])
      .then(([b, p]) => {
        setBranches(b.data.items || []);
        setProjects(p.data.items || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const divisions = useMemo(
    () => [...new Set(branches.map((b) => b.division).filter(Boolean))].sort(),
    [branches],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return branches.filter((b) => {
      if (project && !(b.enabledProjects || []).includes(project)) return false;
      if (division && b.division !== division) return false;
      if (needle) {
        const hay = [b.name, b.code, b.district, b.upazila, b.division, b.address].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [branches, project, division, q]);

  if (loading) return <Loading label="Loading branches…" />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Branch Locator</h1>
        <p className="text-muted-foreground mt-1">Find the GBSKS branch nearest to you and the programmes it runs.</p>
      </div>

      <Card className="p-4 mb-8">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, district…" className="pl-8" />
          </div>
          <Select value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="">All programmes</option>
            {projects.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
          </Select>
          <Select value={division} onChange={(e) => setDivision(e.target.value)}>
            <option value="">All divisions</option>
            {divisions.map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState title="No branches match your filter" message="Try clearing the search or choosing another programme." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => (
            <Card key={b._id} className="p-5 flex flex-col">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Building className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold truncate">{b.name}</h3>
                  <p className="text-xs text-muted-foreground">{b.code} · {b.type}</p>
                </div>
              </div>

              {(b.enabledProjects || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {b.enabledProjects.map((p) => <Badge key={p} variant="secondary" className="capitalize">{p}</Badge>)}
                </div>
              )}

              <div className="mt-4 space-y-1.5 text-sm text-muted-foreground flex-1">
                {b.address && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-0.5 shrink-0" /> <span>{b.address}{!b.address.includes(String(b.district)) && b.district ? `, ${b.district}` : ""}</span></p>}
                {!b.address && (b.upazila || b.district) && <p className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-0.5 shrink-0" /> <span>{[b.upazila, b.district, b.division].filter(Boolean).join(", ")}</span></p>}
                {b.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> {fmtPhone(b.phone)}</p>}
                {b.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {b.email}</p>}
              </div>

              {(b.mapUrl || (b.geo?.lat && b.geo?.lng)) && (
                <Button asChild variant="outline" size="sm" className="mt-4 self-start">
                  <a
                    href={b.mapUrl || `https://www.google.com/maps?q=${b.geo.lat},${b.geo.lng}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MapPinned className="h-4 w-4" /> View on map
                  </a>
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
