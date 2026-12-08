import { useEffect, useState } from "react";
import QRCode from "qrcode";

// ---------------------------------------------------------------------------
// PHCTP printable cards — A4 admit slip, trainee ID card and certificate.
//
// Each component carries a unique print class plus a self-contained print
// stylesheet (mirroring AdmissionFormPHCTP) so ONLY the printable node is
// visible when window.print() runs. All three accept plain data objects (or
// saved DB rows) and degrade gracefully to "—" for any missing field.
// ---------------------------------------------------------------------------

const dash = (v) => (v === undefined || v === null || v === "" ? "—" : v);

const STATUS_LABEL = { new: "Pending", reviewing: "Pending", approved: "Approved", rejected: "Rejected" };
const statusLabel = (status) => STATUS_LABEL[String(status || "").toLowerCase()] || "Pending";

const fmtDate = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB");
};

// Isolate the print node so only it appears on paper (A4, no background chrome).
const printStyles = (cls) => `
  @page { size: A4; margin: 12mm; }
  @media print {
    body * { visibility: hidden }
    .${cls}, .${cls} * { visibility: visible }
    .${cls} { position: absolute; left: 0; top: 0; width: 100%; }
  }
`;

function OrgMark({ org, className = "h-16 w-16" }) {
  if (org?.logoUrl) {
    return <img src={org.logoUrl} alt={org?.name || "logo"} className={`${className} object-contain`} />;
  }
  return (
    <div className={`${className} flex items-center justify-center border border-black text-xs font-bold`}>
      {(org?.shortName || "GB").slice(0, 2)}
    </div>
  );
}

// --- 1. Admit slip ---------------------------------------------------------

export function AdmitSlipPrint({ application, org = {} }) {
  const app = application || {};
  const rows = [
    ["Form No.", app.formNo || app.payload?.formNo],
    ["Batch No.", app.batchNo || app.payload?.batchNo],
    ["Applicant name", app.name || app.payload?.nameEn],
    ["Course", app.courseTitle || app.payload?.tradeName],
    ["Phone", app.phone || app.payload?.phonePrimary],
    ["Submitted date", fmtDate(app.createdAt)],
  ];

  return (
    <div className="phctp-admit-slip">
      <style>{printStyles("phctp-admit-slip")}</style>
      <div
        className="phctp-admit-slip mx-auto w-full bg-white p-8 text-black"
        style={{ maxWidth: "210mm", border: "1px solid #000" }}
      >
        {/* HEADER — org mark · titles */}
        <div className="flex items-center gap-4 border-b border-black pb-4">
          <OrgMark org={org} />
          <div className="min-w-0 flex-1 text-center">
            <div className="text-[15px] font-bold uppercase leading-tight">{org?.name || "Glory Bandhu-Protim Samaj Kallayan Sangstha"}</div>
            <div className="text-[13px] font-semibold uppercase leading-tight">Vocational Training Project</div>
          </div>
          <div className="w-16" />
        </div>

        <div className="mt-6 text-center text-[18px] font-bold uppercase underline">Admission — Admit Slip</div>

        <table className="mt-6 w-full border-collapse text-[14px]">
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label} className="border-b border-dotted border-black/50">
                <td className="w-1/3 py-2 pr-3 font-medium align-top">{label}</td>
                <td className="py-2 align-top">{dash(value)}</td>
              </tr>
            ))}
            <tr className="border-b border-dotted border-black/50">
              <td className="w-1/3 py-2 pr-3 font-medium align-top">Status</td>
              <td className="py-2 align-top font-bold uppercase">{statusLabel(app.status)}</td>
            </tr>
          </tbody>
        </table>

        {app.handledNote ? (
          <div className="mt-5 text-[13px]">
            <div className="font-semibold">Note</div>
            <div className="mt-1 whitespace-pre-wrap">{app.handledNote}</div>
          </div>
        ) : null}

        {/* TERMS */}
        <div className="mt-6 border border-black/60 p-3 text-[12px] leading-relaxed">
          <div className="font-bold uppercase">Terms</div>
          <ul className="mt-1 list-disc pl-5">
            <li>Bring this admit slip and a valid photo ID on the reporting date.</li>
            <li>Report at least 30 minutes before the scheduled time.</li>
            <li>Admission is subject to verification of the submitted documents.</li>
          </ul>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-16 text-[12px]">
          <div className="text-center">
            <div className="mx-auto w-40 border-t border-black" />
            <div className="mt-1">Applicant signature</div>
          </div>
          <div className="text-center">
            <div className="mx-auto w-40 border-t border-black" />
            <div className="mt-1">Program Head</div>
          </div>
        </div>

        <div className="mt-8 text-center text-[11px] text-black/70">This is a computer-generated admit slip.</div>
      </div>
    </div>
  );
}

// --- 2. Trainee ID card ----------------------------------------------------

export function TraineeIdCardPrint({ trainee, org = {} }) {
  const t = trainee || {};
  const [qr, setQr] = useState(null);

  const initials =
    String(t.name || "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "—";

  useEffect(() => {
    let alive = true;
    const text = `PHCTP Trainee | ${t.traineeNo || ""} | ${t.name || ""}`;
    QRCode.toDataURL(text, { width: 180, margin: 1 })
      .then((url) => { if (alive) setQr(url); })
      .catch(() => { if (alive) setQr(null); });
    return () => { alive = false; };
  }, [t.traineeNo, t.name]);

  return (
    <div className="phctp-trainee-id">
      <style>{printStyles("phctp-trainee-id")}</style>
      <div className="phctp-trainee-id mx-auto w-full bg-white p-8 text-black" style={{ maxWidth: "210mm" }}>
        <div className="mx-auto" style={{ width: "86mm", height: "54mm" }}>
          <div className="flex h-full flex-col overflow-hidden border border-black bg-white">
            {/* HEADER STRIP */}
            <div className="flex items-center gap-2 border-b border-black px-3 py-1.5">
              <OrgMark org={org} className="h-7 w-7" />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-[11px] font-bold uppercase">{org?.shortName || "GBSKS"}</div>
                <div className="truncate text-[8px] font-semibold uppercase">Vocational Training — ID Card</div>
              </div>
            </div>

            {/* BODY */}
            <div className="flex min-h-0 flex-1 gap-3 p-3">
              <div className="flex h-full w-[20mm] shrink-0 items-center justify-center overflow-hidden border border-black">
                {t.photo ? (
                  <img src={t.photo} alt={t.name || "trainee"} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[22px] font-black text-black/40">{initials}</span>
                )}
              </div>

              <div className="min-w-0 flex-1 text-[10px] leading-tight">
                <div className="truncate text-[12px] font-bold">{dash(t.name)}</div>
                <div className="mt-1"><span className="font-medium">Trainee No:</span> {dash(t.traineeNo)}</div>
                {(t.gender || t.bloodGroup) && (
                  <div className="mt-0.5">
                    {t.gender ? <span><span className="font-medium">Gender:</span> {t.gender} </span> : null}
                    {t.bloodGroup ? <span><span className="font-medium">Blood:</span> {t.bloodGroup}</span> : null}
                  </div>
                )}
                <div className="mt-0.5"><span className="font-medium">Phone:</span> {dash(t.phone || t.guardianPhone)}</div>
              </div>

              <div className="flex w-[16mm] shrink-0 items-center justify-center">
                {qr ? (
                  <img src={qr} alt="Trainee QR" className="h-[16mm] w-[16mm]" />
                ) : (
                  <div className="flex h-[16mm] w-[16mm] items-center justify-center border border-dashed border-black/40 text-[7px] text-black/40">
                    QR
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-black px-3 py-1 text-center text-[7px] text-black/70">
              This card is the property of {org?.shortName || "GBSKS"} and must be produced on demand.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- 3. Certificate --------------------------------------------------------

export function CertificatePrint({ certificate, org = {} }) {
  const cert = certificate || {};
  const snap = cert.snapshot || {};
  const [qr, setQr] = useState(null);

  useEffect(() => {
    let alive = true;
    const url = `${window.location.origin}/verify/certificate/${cert.qrToken || ""}`;
    QRCode.toDataURL(url, { width: 200, margin: 1 })
      .then((u) => { if (alive) setQr(u); })
      .catch(() => { if (alive) setQr(null); });
    return () => { alive = false; };
  }, [cert.qrToken]);

  return (
    <div className="phctp-certificate">
      <style>{printStyles("phctp-certificate")}</style>
      <div
        className="phctp-certificate mx-auto w-full bg-white p-4 text-black"
        style={{ maxWidth: "210mm", minHeight: "260mm" }}
      >
        <div className="flex h-full flex-col border-4 border-double border-black p-2" style={{ minHeight: "240mm" }}>
          <div className="flex min-h-0 flex-1 flex-col border border-black px-10 py-10">
            {/* HEADER */}
            <div className="flex items-center gap-4">
              <OrgMark org={org} className="h-20 w-20" />
              <div className="min-w-0 flex-1 text-center">
                <div className="text-[17px] font-bold uppercase leading-tight">{org?.name || "Glory Bandhu-Protim Samaj Kallayan Sangstha"}</div>
                <div className="text-[13px] font-semibold uppercase leading-tight">Vocational Training Project</div>
                {org?.tagline ? <div className="text-[11px] italic">{org.tagline}</div> : null}
              </div>
              <div className="w-20" />
            </div>

            <div className="mt-12 text-center">
              <div className="text-[26px] font-black uppercase tracking-[0.15em]">Certificate of Completion</div>
              <div className="mt-1 text-[12px] uppercase tracking-widest text-black/70">Vocational Training Programme</div>
            </div>

            <div className="mt-10 text-center text-[15px] leading-relaxed">
              <div>This is to certify that</div>
              <div className="mt-3 text-[24px] font-bold underline">{dash(snap.traineeName)}</div>
              <div className="mt-3">
                has successfully completed the course
                <span className="font-semibold"> {dash(snap.courseTitle)}</span>
                {snap.batchCode ? <> (Batch <span className="font-semibold">{snap.batchCode}</span>)</> : null}.
              </div>
            </div>

            {/* META */}
            <div className="mt-12 flex items-end justify-between gap-6 text-[12px]">
              <div className="space-y-1">
                <div><span className="font-medium">Serial No:</span> {dash(cert.serialNo)}</div>
                <div><span className="font-medium">Batch:</span> {dash(snap.batchCode)}</div>
                <div><span className="font-medium">Issued:</span> {fmtDate(cert.issueDate || snap.issueDate)}</div>
              </div>
              <div className="text-center">
                {qr ? (
                  <img src={qr} alt="Certificate QR" className="h-[28mm] w-[28mm]" />
                ) : (
                  <div className="flex h-[28mm] w-[28mm] items-center justify-center border border-dashed border-black/40 text-[9px] text-black/40">
                    QR
                  </div>
                )}
                <div className="mt-1 text-[9px] text-black/60">Scan to verify</div>
              </div>
            </div>

            {/* SIGNATURE RULES */}
            <div className="mt-auto grid grid-cols-3 gap-10 pt-16 text-[12px]">
              {["Date", "Program Head", "Chairman (GBSKS)"].map((label) => (
                <div key={label} className="text-center">
                  <div className="mx-auto w-40 border-t border-black" />
                  <div className="mt-1">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdmitSlipPrint;
