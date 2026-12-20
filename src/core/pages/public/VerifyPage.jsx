import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ShieldCheck, ShieldX, Search, GraduationCap, HeartPulse, QrCode, ArrowLeft, Printer,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Input } from "../../../components/ui/input";
import { Loading, Select } from "../../components/common.jsx";
import CertificateCanvas, { normalizeDesign, printCertificate, verifyUrlFor } from "../../components/CertificateCanvas.jsx";
import core from "../../api/coreClient.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Public QR verification pages. These are opened by scanning the QR printed on
// a training certificate or a medical health card, and are intentionally
// OUTSIDE the portal layouts and require no login. Both call the public
// verify endpoints and show a tamper-check verdict.
// ---------------------------------------------------------------------------

export function VerifyLandingPage() {
  const navigate = useNavigate();
  const [type, setType] = useState("certificate");
  const [token, setToken] = useState("");

  const go = (e) => {
    e.preventDefault();
    const t = token.trim();
    if (!t) return;
    navigate(`/verify/${type === "certificate" ? "certificate" : "health-card"}/${encodeURIComponent(t)}`);
  };

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg p-8">
        <div className="text-center mb-6">
          <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
            <QrCode className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold">Verify a document</h1>
          <p className="text-muted-foreground mt-1 text-sm">Enter the token from the QR code to confirm a certificate or health card.</p>
        </div>
        <form onSubmit={go} className="space-y-4">
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="certificate">Training certificate</option>
            <option value="health-card">Medical health card</option>
          </Select>
          <Input value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste verification token" />
          <Button type="submit" className="w-full"><Search className="h-4 w-4" /> Verify</Button>
        </form>
        <div className="mt-6 text-center">
          <Link to="/site" className="text-sm text-muted-foreground hover:text-foreground">← Back to website</Link>
        </div>
      </Card>
    </div>
  );
}

export function VerifyCertificatePage() {
  const { token } = useParams();
  const { date } = useOrgConfig();
  const sheetRef = useRef(null);
  const [state, setState] = useState({ loading: true, valid: false, data: null, template: null, notFound: false });

  useEffect(() => {
    core.get(`/training/certificates/verify/${encodeURIComponent(token)}`)
      .then(({ data }) => setState({ loading: false, valid: !!data.valid, data: data.certificate || null, template: data.template || null, notFound: false }))
      .catch((err) => setState({ loading: false, valid: false, data: null, template: null, notFound: err?.response?.status === 404 }))
      ;
  }, [token]);

  const c = state.data;
  // The full certificate is only shown for an authentic, valid record — a
  // tampered / revoked one gets the verdict and the raw details only.
  const certificate = state.valid && c ? (
    <div className="mb-6 space-y-3">
      <CertificateCanvas
        innerRef={sheetRef}
        design={normalizeDesign(state.template)}
        verifyUrl={verifyUrlFor(token)}
        data={{
          certificateNo: c.certificateNo || c.serialNo,
          traineeName: c.holderName,
          fatherName: c.fatherName,
          motherName: c.motherName,
          dob: c.dob,
          courseTitle: c.courseTitle,
          duration: c.duration,
          batchCode: c.batchCode,
          issueDate: c.issueDate,
        }}
      />
      <div className="text-center">
        <Button type="button" onClick={() => printCertificate(sheetRef.current)}><Printer className="h-4 w-4" /> Print / Save as PDF</Button>
      </div>
    </div>
  ) : null;

  return (
    <VerifyShell
      loading={state.loading}
      valid={state.valid}
      notFound={state.notFound}
      icon={GraduationCap}
      title="Training Certificate"
      wide={!!certificate}
      extra={certificate}
      rows={c ? [
        ["Serial No", c.serialNo],
        ["Holder name", c.holderName],
        ["Course", c.courseTitle],
        ["Batch", c.batchCode],
        ["Issue date", date(c.issueDate)],
        ["Status", c.status],
      ] : []}
    />
  );
}

export function VerifyHealthCardPage() {
  const { token } = useParams();
  const { date } = useOrgConfig();
  const [state, setState] = useState({ loading: true, valid: false, data: null, notFound: false });

  useEffect(() => {
    core.get(`/medical/health-cards/verify/${encodeURIComponent(token)}`)
      .then(({ data }) => setState({ loading: false, valid: !!data.valid, data: data.card || null, notFound: false }))
      .catch((err) => setState({ loading: false, valid: false, data: null, notFound: err?.response?.status === 404 }));
  }, [token]);

  return (
    <VerifyShell
      loading={state.loading}
      valid={state.valid}
      notFound={state.notFound}
      icon={HeartPulse}
      title="Health Card"
      rows={state.data ? [
        ["Card No", state.data.cardNo],
        ["Patient No", state.data.patientNo],
        ["Holder name", state.data.holderName],
        ["Category", state.data.category],
        ["Blood group", state.data.bloodGroup],
        ["Issued", date(state.data.issuedAt)],
        ["Expires", state.data.expiresAt ? date(state.data.expiresAt) : "—"],
        ["Status", state.data.status],
      ] : []}
    />
  );
}

function VerifyShell({ loading, valid, notFound, icon: Icon, title, rows, wide = false, extra = null }) {
  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <Card className={`w-full ${wide ? "max-w-5xl" : "max-w-lg"} overflow-hidden`}>
        <div className={`p-6 text-center text-white ${valid ? "bg-emerald-600" : notFound ? "bg-slate-600" : "bg-red-600"}`}>
          <div className="h-14 w-14 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3">
            {valid ? <ShieldCheck className="h-8 w-8" /> : <ShieldX className="h-8 w-8" />}
          </div>
          <h1 className="text-xl font-bold flex items-center justify-center gap-2"><Icon className="h-5 w-5" /> {title}</h1>
          <p className="text-sm opacity-95 mt-1">
            {loading ? "Verifying…" : valid ? "This document is authentic and valid." : notFound ? "No matching record was found." : "This document could not be verified."}
          </p>
        </div>

        <div className="p-6">
          {loading ? (
            <Loading label="Checking the registry…" />
          ) : (
            <>
              <div className="mb-4 text-center">
                <Badge variant={valid ? "success" : notFound ? "secondary" : "destructive"} className="text-sm px-3 py-1">
                  {valid ? "Verified" : notFound ? "Not found" : "Invalid / tampered"}
                </Badge>
              </div>
              {extra}
              {rows.length > 0 && (
                <dl className="divide-y text-sm">
                  {rows.map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between py-2.5">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-medium text-right">{v || "—"}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="mt-6 text-center">
                <Button asChild variant="outline"><Link to="/site"><ArrowLeft className="h-4 w-4" /> Back to website</Link></Button>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
