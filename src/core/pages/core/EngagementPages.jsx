import { useEffect, useState } from "react";
import { Check, X, Eye, MailOpen, Reply, TrendingUp, Printer } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import {
  PageHeader, SectionCard, DataTable, Pagination, SearchBar, FormField, StatusBadge, Modal, Select, Textarea, useToast,
} from "../../components/common.jsx";
import { AdmissionFormPrintView } from "../../components/AdmissionFormPHCTP.jsx";
import { api } from "../../api/crud.js";
import { addDonationImpact } from "../../api/coreAuth.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Public engagement management — donations, online applications and contact
// messages. Each is a paginated, filterable list with status actions.
// ---------------------------------------------------------------------------

function useList(resource, { status, type } = {}) {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const load = () => {
    setLoading(true);
    resource.list({ page, limit: 10, q: q || undefined, status: status || undefined, type: type || undefined })
      .then((res) => {
        setRows(res.items || []);
        setMeta({ page: res.page || 1, pages: res.pages || 1, total: res.total || 0 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(load, [page, status, type]);
  return { rows, meta, page, setPage, q, setQ, loading, load };
}

// --- Donations -------------------------------------------------------------

const DONATION_STATUS = ["", "pending", "confirmed", "cancelled"];

export function DonationsPage() {
  const { money, date } = useOrgConfig();
  const toast = useToast();
  const [status, setStatus] = useState("");
  const list = useList(api.donations, { status });
  const [view, setView] = useState(null);
  const [impactFor, setImpactFor] = useState(null);
  const [impact, setImpact] = useState({ title: "", description: "", project: "", cause: "", beneficiaries: 0, amountUsed: 0, progress: 0 });
  const [impactSaving, setImpactSaving] = useState(false);

  const setDocStatus = async (row, value) => {
    try { await api.donations.update(row._id, { status: value }); toast.success(`Donation ${value}.`); list.load(); }
    catch { toast.error("Could not update the donation."); }
  };

  const openImpact = (row) => {
    setImpact({ title: "", description: "", project: row.type && row.type !== "general" ? row.type : "", cause: row.purpose || "", beneficiaries: 0, amountUsed: row.amount || 0, progress: 0 });
    setImpactFor(row);
  };

  const saveImpact = async () => {
    if (!impact.title.trim()) { toast.error("A title is required for the impact update."); return; }
    setImpactSaving(true);
    try {
      await addDonationImpact(impactFor._id, impact);
      toast.success("Impact update published to the donor's dashboard.");
      setImpactFor(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not publish the impact update.");
    } finally {
      setImpactSaving(false);
    }
  };

  const columns = [
    { key: "receiptNo", header: "Receipt", render: (r) => <span className="font-mono text-xs">{r.receiptNo || "—"}</span> },
    { key: "donorName", header: "Donor", render: (r) => (
      <div><div className="font-medium">{r.donorName}</div><div className="text-xs text-muted-foreground">{r.phone || r.email || ""}</div></div>
    ) },
    { key: "amount", header: "Amount", render: (r) => <span className="font-semibold text-emerald-600">{money(r.amount)}</span> },
    { key: "type", header: "Type", render: (r) => <span className="capitalize text-xs rounded bg-muted px-1.5 py-0.5">{r.type}</span> },
    { key: "method", header: "Method", render: (r) => <span className="capitalize">{r.method}</span> },
    { key: "createdAt", header: "Date", render: (r) => date(r.createdAt) },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "actions", header: "", className: "text-right", render: (r) => (
      <div className="flex justify-end gap-1">
        <Button variant="ghost" size="icon" onClick={() => setView(r)} title="Details"><Eye className="h-4 w-4" /></Button>
        {r.status === "confirmed" && <Button variant="ghost" size="icon" onClick={() => openImpact(r)} title="Add impact update"><TrendingUp className="h-4 w-4 text-sky-600" /></Button>}
        {r.status !== "confirmed" && <Button variant="ghost" size="icon" onClick={() => setDocStatus(r, "confirmed")} title="Confirm"><Check className="h-4 w-4 text-emerald-600" /></Button>}
        {r.status !== "cancelled" && <Button variant="ghost" size="icon" onClick={() => setDocStatus(r, "cancelled")} title="Cancel"><X className="h-4 w-4 text-destructive" /></Button>}
      </div>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Donations" subtitle="Verify and confirm pledges received through the website" />
      <SectionCard bodyClassName="p-0">
        <div className="p-4 border-b flex flex-wrap items-center gap-3">
          <SearchBar value={list.q} onChange={list.setQ} placeholder="Search donor, receipt…" onSubmit={() => { list.setPage(1); list.load(); }} />
          <Select value={status} onChange={(e) => { setStatus(e.target.value); list.setPage(1); }} className="w-full sm:w-44 sm:ml-auto">
            {DONATION_STATUS.map((s) => <option key={s} value={s}>{s ? s.charAt(0).toUpperCase() + s.slice(1) : "All statuses"}</option>)}
          </Select>
        </div>
        <div className="p-4">
          <DataTable columns={columns} rows={list.rows} loading={list.loading} />
          <Pagination page={list.meta.page} pages={list.meta.pages} total={list.meta.total} onPage={list.setPage} />
        </div>
      </SectionCard>

      <Modal open={!!view} onClose={() => setView(null)} title="Donation details" size="md">
        {view && (
          <dl className="divide-y text-sm">
            {[
              ["Receipt", view.receiptNo], ["Donor", view.donorName], ["Phone", view.phone], ["Email", view.email],
              ["Amount", money(view.amount)], ["Type", view.type], ["Method", view.method], ["Transaction ref", view.trxRef],
              ["Purpose", view.purpose], ["Note", view.note], ["Status", view.status], ["Date", date(view.createdAt)],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">{k}</dt><dd className="font-medium text-right">{v || "—"}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>

      <Modal
        open={!!impactFor}
        onClose={() => setImpactFor(null)}
        title="Add fund impact update"
        description={impactFor ? `Show ${impactFor.donorName} how this donation is being used.` : ""}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setImpactFor(null)}>Cancel</Button>
            <Button onClick={saveImpact} disabled={impactSaving}>{impactSaving ? "Publishing…" : "Publish update"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Title" required>
            <Input value={impact.title} onChange={(e) => setImpact({ ...impact, title: e.target.value })} placeholder="e.g. 20 children enrolled this month" />
          </FormField>
          <FormField label="Description">
            <Textarea rows={3} value={impact.description} onChange={(e) => setImpact({ ...impact, description: e.target.value })} placeholder="How were the funds used?" />
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Project">
              <Input value={impact.project} onChange={(e) => setImpact({ ...impact, project: e.target.value })} placeholder="school | training | medical" />
            </FormField>
            <FormField label="Cause">
              <Input value={impact.cause} onChange={(e) => setImpact({ ...impact, cause: e.target.value })} placeholder="e.g. Community Health Fund" />
            </FormField>
            <FormField label="Beneficiaries">
              <Input type="number" value={impact.beneficiaries} onChange={(e) => setImpact({ ...impact, beneficiaries: Number(e.target.value) })} />
            </FormField>
            <FormField label="Amount used (৳)">
              <Input type="number" value={impact.amountUsed} onChange={(e) => setImpact({ ...impact, amountUsed: Number(e.target.value) })} />
            </FormField>
            <FormField label="Progress (%)" className="sm:col-span-2">
              <Input type="number" min={0} max={100} value={impact.progress} onChange={(e) => setImpact({ ...impact, progress: Number(e.target.value) })} />
            </FormField>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// --- Applications ----------------------------------------------------------

export function ApplicationsPage() {
  const { date, org } = useOrgConfig();
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [printRow, setPrintRow] = useState(null);
  const list = useList(api.applications, { status, type });

  const TYPES = ["", "school-admission", "training-enrollment", "doctor-appointment", "volunteer", "general"];

  const setDocStatus = async (row, value) => {
    try { await api.applications.update(row._id, { status: value }); toast.success(`Application ${value}.`); list.load(); }
    catch { toast.error("Could not update the application."); }
  };

  const columns = [
    { key: "name", header: "Applicant", render: (r) => (
      <div><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.phone || r.email || ""}</div></div>
    ) },
    { key: "type", header: "Type", render: (r) => <span className="text-xs rounded bg-muted px-1.5 py-0.5">{r.type}</span> },
    { key: "projectKey", header: "Project", render: (r) => <span className="capitalize">{r.projectKey}</span> },
    { key: "preferredDate", header: "Preferred", render: (r) => (r.preferredDate ? date(r.preferredDate) : "—") },
    { key: "createdAt", header: "Received", render: (r) => date(r.createdAt) },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "actions", header: "", className: "text-right", render: (r) => (
      <div className="flex justify-end gap-1">
        {r.type === "training-enrollment" && <Button variant="ghost" size="icon" title="View / print admission form" onClick={() => setPrintRow(r)}><Printer className="h-4 w-4 text-sky-600" /></Button>}
        {r.status !== "reviewing" && <Button variant="ghost" size="icon" title="Mark reviewing" onClick={() => setDocStatus(r, "reviewing")}><Eye className="h-4 w-4" /></Button>}
        {r.status !== "approved" && <Button variant="ghost" size="icon" title="Approve" onClick={() => setDocStatus(r, "approved")}><Check className="h-4 w-4 text-emerald-600" /></Button>}
        {r.status !== "rejected" && <Button variant="ghost" size="icon" title="Reject" onClick={() => setDocStatus(r, "rejected")}><X className="h-4 w-4 text-destructive" /></Button>}
      </div>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Online Applications" subtitle="Admissions, course enrolments, appointments and volunteer requests" />
      <SectionCard bodyClassName="p-0">
        <div className="p-4 border-b flex flex-wrap items-center gap-3">
          <SearchBar value={list.q} onChange={list.setQ} placeholder="Search applicant…" onSubmit={() => { list.setPage(1); list.load(); }} />
          <Select value={type} onChange={(e) => { setType(e.target.value); list.setPage(1); }} className="w-full sm:w-52">
            {TYPES.map((t) => <option key={t} value={t}>{t || "All types"}</option>)}
          </Select>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); list.setPage(1); }} className="w-full sm:w-44">
            <option value="">All statuses</option>
            {["new", "reviewing", "approved", "rejected"].map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <div className="p-4">
          <DataTable columns={columns} rows={list.rows} loading={list.loading} />
          <Pagination page={list.meta.page} pages={list.meta.pages} total={list.meta.total} onPage={list.setPage} />
        </div>
      </SectionCard>

      <Modal
        open={!!printRow}
        onClose={() => setPrintRow(null)}
        title="Admission form"
        description={printRow ? `${printRow.name || ""}${printRow.phone ? ` — ${printRow.phone}` : ""}` : ""}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setPrintRow(null)}>Close</Button>
            <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
          </>
        }
      >
        {printRow && <AdmissionFormPrintView application={printRow} org={org} />}
      </Modal>
    </div>
  );
}

// --- Messages --------------------------------------------------------------

export function MessagesPage() {
  const { date } = useOrgConfig();
  const toast = useToast();
  const [status, setStatus] = useState("");
  const list = useList(api.messages, { status });
  const [view, setView] = useState(null);

  const setDocStatus = async (row, value) => {
    try { await api.messages.update(row._id, { status: value }); toast.success(`Message marked ${value}.`); list.load(); setView(null); }
    catch { toast.error("Could not update the message."); }
  };

  const columns = [
    { key: "name", header: "From", render: (r) => (
      <div><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.email || r.phone || ""}</div></div>
    ) },
    { key: "subject", header: "Subject", render: (r) => r.subject || "—" },
    { key: "message", header: "Message", render: (r) => <span className="text-muted-foreground line-clamp-1">{r.message}</span> },
    { key: "createdAt", header: "Received", render: (r) => date(r.createdAt) },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "actions", header: "", className: "text-right", render: (r) => (
      <div className="flex justify-end gap-1">
        <Button variant="ghost" size="icon" title="View" onClick={() => { setView(r); if (r.status === "new") setDocStatus(r, "read"); }}><Eye className="h-4 w-4" /></Button>
        {r.status !== "replied" && <Button variant="ghost" size="icon" title="Mark replied" onClick={() => setDocStatus(r, "replied")}><Reply className="h-4 w-4 text-emerald-600" /></Button>}
        {r.status === "new" && <Button variant="ghost" size="icon" title="Mark read" onClick={() => setDocStatus(r, "read")}><MailOpen className="h-4 w-4" /></Button>}
      </div>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Contact Messages" subtitle="Enquiries submitted through the public website" />
      <SectionCard bodyClassName="p-0">
        <div className="p-4 border-b flex flex-wrap items-center gap-3">
          <SearchBar value={list.q} onChange={list.setQ} placeholder="Search messages…" onSubmit={() => { list.setPage(1); list.load(); }} />
          <Select value={status} onChange={(e) => { setStatus(e.target.value); list.setPage(1); }} className="w-full sm:w-44 sm:ml-auto">
            <option value="">All statuses</option>
            {["new", "read", "replied"].map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <div className="p-4">
          <DataTable columns={columns} rows={list.rows} loading={list.loading} />
          <Pagination page={list.meta.page} pages={list.meta.pages} total={list.meta.total} onPage={list.setPage} />
        </div>
      </SectionCard>

      <Modal open={!!view} onClose={() => setView(null)} title="Message" size="md"
        footer={view && (
          <>
            <Button variant="outline" onClick={() => setView(null)}>Close</Button>
            {view.email && <Button asChild variant="outline"><a href={`mailto:${view.email}?subject=Re: ${encodeURIComponent(view.subject || "")}`}><Reply className="h-4 w-4" /> Reply by email</a></Button>}
            <Button onClick={() => setDocStatus(view, "replied")}>Mark replied</Button>
          </>
        )}
      >
        {view && (
          <div className="space-y-3 text-sm">
            <div><span className="text-muted-foreground">From:</span> <span className="font-medium">{view.name}</span></div>
            {view.email && <div><span className="text-muted-foreground">Email:</span> {view.email}</div>}
            {view.phone && <div><span className="text-muted-foreground">Phone:</span> {view.phone}</div>}
            {view.subject && <div><span className="text-muted-foreground">Subject:</span> {view.subject}</div>}
            <div className="pt-2 border-t whitespace-pre-line">{view.message}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
