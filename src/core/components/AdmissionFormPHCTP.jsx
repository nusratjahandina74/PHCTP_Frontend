import { cn } from "../../lib/utils";

// ---------------------------------------------------------------------------
// Official PHCTP Admission Form — reusable A4-printable view.
//
// `AdmissionFormPrintView` renders the exact official form layout from a data
// object that may be either a SAVED DB application (shape: { name, phone,
// payload }) or a LOCAL draft ({ applicantName, phonePrimary, ... }). Every
// field is normalised through `normalise()` so callers can pass either shape.
// A self-contained print stylesheet ensures only this form prints.
// ---------------------------------------------------------------------------

const EDU_HEADERS = ["Name of Exam", "Name of Institute", "Group", "Result", "Passing Year"];

// Normalise both a saved PublicApplication and an in-progress form draft into
// one flat shape the layout can render without branching everywhere.
function normalise(application) {
  const app = application || {};
  const p = app.payload || {};
  return {
    formNo: p.formNo || app.formNo || "",
    batchNo: p.batchNo || app.batchNo || "",
    photo: p.photo || app.photo || "",
    nameEn: p.nameEn || app.name || app.applicantName || "",
    nameBn: p.nameBn || app.nameBn || "",
    motherEn: p.motherEn || app.motherEn || "",
    motherBn: p.motherBn || app.motherBn || "",
    fatherEn: p.fatherEn || app.fatherEn || "",
    fatherBn: p.fatherBn || app.fatherBn || "",
    presentAddress: p.presentAddress || app.presentAddress || "",
    permanentAddress: p.permanentAddress || app.permanentAddress || "",
    phonePrimary: p.phonePrimary || app.phone || app.phonePrimary || "",
    phoneSecondary: p.phoneSecondary || app.phoneSecondary || "",
    nationality: p.nationality || app.nationality || "",
    nationalityOther: p.nationalityOther || app.nationalityOther || "",
    nid: p.nid || app.nid || "",
    occupation: p.occupation || app.occupation || "",
    education: Array.isArray(p.education) ? p.education : (Array.isArray(app.education) ? app.education : []),
    otherQualification: p.otherQualification || app.otherQualification || "",
    tradeName: p.tradeName || app.tradeName || "",
    tradeCustom: p.tradeCustom || app.tradeCustom || "",
  };
}

function InfoLine({ label, value, className }) {
  return (
    <div className={cn("flex items-baseline gap-2 py-0.5 text-[13px] leading-tight", className)}>
      <span className="font-medium whitespace-nowrap">{label}</span>
      <span className="min-w-0 flex-1 border-b border-dotted border-black/60 pb-0.5">{value || ""}</span>
    </div>
  );
}

// The 5-column educational qualification table. Extra blank rows are rendered
// so the section always fills the page, matching the printed official form.
export function EducationRows({ education = [], minRows = 6 }) {
  const items = Array.isArray(education) ? education : [];
  const total = Math.max(minRows, items.length);
  const rows = Array.from({ length: total }, (_, i) => items[i] || {});
  return (
    <table className="w-full border-collapse text-[12px]">
      <thead>
        <tr>
          {EDU_HEADERS.map((h) => (
            <th key={h} className="border border-black px-2 py-1 text-left font-semibold">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((e, i) => (
          <tr key={i}>
            <td className="border border-black px-2 py-1">{e.exam || ""}</td>
            <td className="border border-black px-2 py-1">{e.institute || ""}</td>
            <td className="border border-black px-2 py-1">{e.group || ""}</td>
            <td className="border border-black px-2 py-1">{e.result || ""}</td>
            <td className="border border-black px-2 py-1">{e.year || ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function AdmissionFormPrintView({ application, org }) {
  const d = normalise(application);
  const trade = d.tradeName === "Others" && d.tradeCustom ? d.tradeCustom : (d.tradeCustom || d.tradeName);
  const nationality = d.nationality === "Others" && d.nationalityOther
    ? `Others: ${d.nationalityOther}`
    : d.nationality;

  return (
    <div className="phctp-admission-print">
      <style>{`
        @page { size: A4; margin: 12mm; }
        @media print {
          body * { visibility: hidden }
          .phctp-admission-print, .phctp-admission-print * { visibility: visible }
          .phctp-admission-print { position: absolute; inset: 0; width: 100%; }
          .phctp-admission-print { border: none !important; }
        }
      `}</style>

      <div
        className="phctp-admission-print relative mx-auto w-full bg-white p-8 text-black"
        style={{ maxWidth: "210mm", border: "1px solid #000" }}
      >
        {/* Subtle centred watermark behind the content */}
        <div aria-hidden className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <span
            className="text-[64px] font-black tracking-widest"
            style={{ color: "rgba(0,0,0,0.05)", transform: "rotate(-45deg)", whiteSpace: "nowrap" }}
          >
            GBSKS • PHCTP
          </span>
        </div>

        <div className="relative">
          {/* HEADER ROW — logo · org titles · passport photo */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex w-20 flex-col items-center">
              {org?.logoUrl ? (
                <img src={org.logoUrl} alt={org?.name || "logo"} className="h-16 w-16 object-contain" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center border border-black text-xs font-bold">
                  {(org?.shortName || "GB").slice(0, 2)}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 text-center">
              <div className="text-[13px] font-bold uppercase leading-tight">Glory Bandhu-Protim Samaj Kallayan Sangstha</div>
              <div className="text-[12px] font-semibold uppercase leading-tight">Vocational Training Project</div>
              <div className="mt-1 text-[14px] font-bold uppercase underline">Admission Form</div>
            </div>
            <div className="w-24 text-center">
              <div className="flex h-28 w-24 items-center justify-center overflow-hidden border border-black">
                {d.photo ? (
                  <img src={d.photo} alt="Applicant" className="h-full w-full object-cover" />
                ) : (
                  <span className="px-1 text-[10px] text-black/50">Passport Size Photo</span>
                )}
              </div>
              <div className="mt-1 text-[10px] font-medium">Passport Size Photo</div>
            </div>
          </div>

          {/* META ROW — Form No. / Batch No. */}
          <div className="mt-4 flex items-baseline justify-between gap-6 text-[13px]">
            <InfoLine label="Form No." value={d.formNo} className="w-1/2" />
            <InfoLine label="Batch No." value={d.batchNo} className="w-1/3" />
          </div>

          {/* SECTION 1 — PERSONAL INFORMATION */}
          <div className="mt-5">
            <div className="border border-black bg-black/5 px-2 py-1 text-[13px] font-bold uppercase">
              Section 1 — Personal Information
            </div>
            <div className="mt-2 space-y-1">
              <InfoLine label="01. Name of Applicant (English)" value={d.nameEn} />
              <InfoLine label="02. Name of Applicant (Bangla)" value={d.nameBn} />
              <InfoLine label="03. Mother's Name (English)" value={d.motherEn} />
              <InfoLine label="04. Mother's Name (Bangla)" value={d.motherBn} />
              <InfoLine label="05. Father's Name (English)" value={d.fatherEn} />
              <InfoLine label="06. Father's Name (Bangla)" value={d.fatherBn} />
              <InfoLine label="07. Present Address" value={d.presentAddress} />
              <InfoLine label="08. Permanent Address" value={d.permanentAddress} />
              <div className="py-0.5 text-[13px] leading-tight">
                <div className="font-medium">09. Contact Number (Active)</div>
                <div className="space-y-0.5 pl-6">
                  <InfoLine label="1. Primary" value={d.phonePrimary} />
                  <InfoLine label="2. Secondary" value={d.phoneSecondary} />
                </div>
              </div>
              <InfoLine label="10. Nationality" value={nationality} />
              <InfoLine label="11. NID / Birth Number" value={d.nid} />
              <InfoLine label="12. Occupation" value={d.occupation} />
            </div>
          </div>

          {/* SECTION 2 — EDUCATIONAL QUALIFICATION DETAILS */}
          <div className="mt-5">
            <div className="border border-black bg-black/5 px-2 py-1 text-[13px] font-bold uppercase">
              Section 2 — Educational Qualification Details
            </div>
            <div className="mt-2">
              <EducationRows education={d.education} />
            </div>
          </div>

          {/* BOTTOM — other qualification & trade */}
          <div className="mt-5 space-y-2">
            <InfoLine label="Other Qualification (Optional)" value={d.otherQualification} />
            <InfoLine label="Name of Trade (Willing to join)" value={trade} />
          </div>

          {/* SIGNATURES */}
          <div className="mt-12 grid grid-cols-3 gap-8 text-[12px]">
            {["Signature of the Applicant", "Signature of Program Head", "Signature of Chairman (GBSKS)"].map((label) => (
              <div key={label} className="text-center">
                <div className="mx-auto w-40 border-t border-black" />
                <div className="mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdmissionFormPrintView;
