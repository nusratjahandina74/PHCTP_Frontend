import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Award, Plus, QrCode, ExternalLink, Printer } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import {
  PageHeader, SectionCard, DataTable, Pagination, SearchBar, FormField, Modal,
  StatusBadge, Select, useToast,
} from "../../components/common.jsx";
import CertificateCanvas, {
  buildCertificateData, normalizeDesign, pickTemplate, printCertificate, verifyUrlFor,
} from "../../components/CertificateCanvas.jsx";
import { api } from "../../api/crud.js";

// Certificate issuance with a QR-code generator. The QR encodes the public
// verification URL printed on the certificate; the code shown here is the
// tamper-proof token minted by the backend (never generated on the client).

export default function CertificatesPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [trainees, setTrainees] = useState([]);
  const [batches, setBatches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [issueOpen, setIssueOpen] = useState(false);
  const [form, setForm] = useState({ traineeId: "", batchId: "" });
  const [saving, setSaving] = useState(false);
  const [qr, setQr] = useState(null);
  const [printCert, setPrintCert] = useState(null);
  const sheetRef = useRef(null);

  useEffect(() => {
    api.training.trainees.list({ limit: 200 }).then((r) => setTrainees(r.items || [])).catch(() => {});
    api.training.batches.list({ limit: 200 }).then((r) => setBatches(r.items || [])).catch(() => {});
    api.training.courses.list({ limit: 200 }).then((r) => setCourses(r.items || [])).catch(() => {});
    api.training.certificateTemplates.list({ limit: 100 }).then((r) => setTemplates(r.items || [])).catch(() => {});
  }, []);

  const load = () => {
    setLoading(true);
    api.training.certificates.list({ page, q: q || undefined })
      .then((res) => {
        setRows(res.items || []);
        setMeta({ page: res.page || 1, pages: res.pages || 1, total: res.total || 0 });
      })
      .catch(() => toast.error("Could not load certificates."))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [page, tick]);

  const issue = async (e) => {
    e.preventDefault();
    if (!form.traineeId || !form.batchId) { toast.error("Select a trainee and a batch."); return; }
    setSaving(true);
    try {
      const res = await api.training.certificates.create(form);
      toast.success("Certificate issued.");
      setIssueOpen(false);
      setForm({ traineeId: "", batchId: "" });
      setTick((t) => t + 1);
      if (res?.item) setPrintCert(res.item); // show the freshly issued certificate
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not issue the certificate.");
    } finally {
      setSaving(false);
    }
  };

  const showQr = async (cert) => {
    const token = cert.qrToken;
    const url = `${window.location.origin}/verify/certificate/${token}`;
    try {
      const dataUrl = await QRCode.toDataURL(url, { width: 240, margin: 1 });
      setQr({ cert, url, dataUrl });
    } catch {
      setQr({ cert, url, dataUrl: null });
    }
  };

  const lookups = { trainees, batches, courses, templates };

  const columns = [
    { key: "serialNo", header: "Serial no", render: (r) => <span className="font-mono text-xs">{r.serialNo}</span> },
    { key: "holder", header: "Holder", render: (r) => r.snapshot?.traineeName || "—" },
    { key: "course", header: "Course", render: (r) => r.snapshot?.courseTitle || "—" },
    { key: "batch", header: "Batch", render: (r) => r.snapshot?.batchCode || "—" },
    { key: "issueDate", header: "Issued", render: (r) => (r.issueDate ? new Date(r.issueDate).toLocaleDateString("en-GB") : "—") },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions", header: "", className: "text-right",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => showQr(r)}><QrCode className="h-4 w-4" /> QR</Button>
          <Button variant="ghost" size="sm" onClick={() => setPrintCert(r)}><Printer className="h-4 w-4" /> View / Print</Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Certificates"
        subtitle="Issue QR-verifiable training certificates"
        actions={<Button onClick={() => setIssueOpen(true)}><Plus className="h-4 w-4" /> Issue certificate</Button>}
      />

      <SectionCard bodyClassName="p-0">
        <div className="p-4 border-b">
          <SearchBar value={q} onChange={setQ} placeholder="Search by serial no…" onSubmit={() => { if (page === 1) setTick((t) => t + 1); else setPage(1); }} />
        </div>
        <div className="p-4">
          <DataTable columns={columns} rows={rows} loading={loading} />
          <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPage={setPage} />
        </div>
      </SectionCard>

      {/* Issue modal */}
      <Modal
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        title="Issue certificate"
        description="Pick the trainee and the batch they completed."
        size="md"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setIssueOpen(false)}>Cancel</Button>
            <Button onClick={issue} disabled={saving}>{saving ? "Issuing…" : "Issue"}</Button>
          </>
        }
      >
        <form onSubmit={issue} className="space-y-4">
          <FormField label="Trainee" required>
            <Select value={form.traineeId} onChange={(e) => setForm({ ...form, traineeId: e.target.value })}>
              <option value="">— Select trainee —</option>
              {trainees.map((t) => <option key={t._id} value={t._id}>{t.name} {t.traineeNo ? `(${t.traineeNo})` : ""}</option>)}
            </Select>
          </FormField>
          <FormField label="Batch" required>
            <Select value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
              <option value="">— Select batch —</option>
              {batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}
            </Select>
          </FormField>
        </form>
      </Modal>

      {/* Print modal — 1-click A4 certificate */}
      <Modal
        open={!!printCert}
        onClose={() => setPrintCert(null)}
        title="Certificate preview"
        description="A4 landscape. Use Print and choose “Save as PDF” to download it."
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setPrintCert(null)}>Close</Button>
            <Button onClick={() => printCertificate(sheetRef.current)}><Printer className="h-4 w-4" /> Print / PDF</Button>
          </>
        }
      >
        {printCert && (
          <CertificateCanvas
            innerRef={sheetRef}
            design={normalizeDesign(pickTemplate(printCert, lookups)?.design)}
            data={buildCertificateData(printCert, lookups)}
            verifyUrl={verifyUrlFor(printCert.qrToken)}
          />
        )}
      </Modal>

      {/* QR modal */}
      <Modal open={!!qr} onClose={() => setQr(null)} title="Certificate QR code" size="sm">
        {qr && (
          <div className="text-center space-y-3">
            <div className="flex items-center justify-center">
              <Award className="h-6 w-6 text-emerald-600 mr-2" />
              <span className="font-semibold">{qr.cert?.snapshot?.traineeName || qr.cert?.serialNo}</span>
            </div>
            {qr.dataUrl ? (
              <img src={qr.dataUrl} alt="Certificate QR" className="mx-auto rounded-lg border" />
            ) : (
              <p className="text-sm text-muted-foreground">QR image unavailable.</p>
            )}
            <Input readOnly value={qr.url} onFocus={(e) => e.target.select()} />
            <a href={qr.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
              <ExternalLink className="h-3.5 w-3.5" /> Open verification page
            </a>
          </div>
        )}
      </Modal>
    </div>
  );
}
