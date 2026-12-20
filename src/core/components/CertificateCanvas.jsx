import { useEffect, useLayoutEffect, useRef, useState } from "react";
import QRCode from "qrcode";

// ---------------------------------------------------------------------------
// Landscape A4 certificate (dark teal + gold double border).
//
// One renderer is shared by the template live-preview (Certificate Templates
// tab), the issued-certificate view/print (Certificates page) and the public QR
// verification page, so all three always look identical.
//
// The sheet is laid out on a fixed 1123 x 794 px canvas (A4 landscape @96dpi,
// ratio 1.414:1) and scaled to fit its container, which keeps the typography
// pixel-perfect at any size and for printing.
// ---------------------------------------------------------------------------

export const CERT_W = 1123;
export const CERT_H = 794;

// Everything the template customizer controls lives in the template's `design`
// object (the existing backend field) — no schema change is needed.
export const DEFAULT_DESIGN = {
  orgTitle: "GLORY BANDHU-PROTIM SAMAJ KALLAYAN SANGSTHA (GBSKS)",
  projectSubtitle: "Primary Health Care And Vocational Training Project (PHCTP)",
  leftLogo: "",
  rightLogo: "",
  watermarkLogo: "",
  watermarkOpacity: 12, // percent, 5 – 40
  leftSignature: { title: "Course Instructor / Head Trainer", name: "", image: "" },
  rightSignature: { title: "Chairman, GBSKS", name: "Mr. Aminul Hoq Babul", image: "" },
};

export const SAMPLE_CERT_DATA = {
  certificateNo: "PHCTP-2026-0001",
  traineeName: "Md. Rahim Uddin",
  fatherName: "Md. Abdul Karim",
  motherName: "Mst. Rahima Begum",
  dob: "2002-05-14",
  courseTitle: "Computer Basic & Office Applications",
  duration: "6 Months",
  batchCode: "CB-2026-01",
  issueDate: new Date().toISOString(),
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const asObject = (v) => {
  if (typeof v === "string") {
    try { return JSON.parse(v) || {}; } catch { return {}; }
  }
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
};

// Fills every missing setting with its default and keeps any unknown keys that
// an older template may already carry.
export const normalizeDesign = (raw) => {
  const d = asObject(raw);
  const op = Number(d.watermarkOpacity);
  const hasOp = d.watermarkOpacity !== undefined && d.watermarkOpacity !== null && d.watermarkOpacity !== "" && Number.isFinite(op);
  return {
    ...d,
    orgTitle: d.orgTitle ?? DEFAULT_DESIGN.orgTitle,
    projectSubtitle: d.projectSubtitle ?? DEFAULT_DESIGN.projectSubtitle,
    leftLogo: d.leftLogo || "",
    rightLogo: d.rightLogo || "",
    watermarkLogo: d.watermarkLogo || "",
    watermarkOpacity: hasOp ? clamp(op, 5, 40) : DEFAULT_DESIGN.watermarkOpacity,
    leftSignature: { ...DEFAULT_DESIGN.leftSignature, ...asObject(d.leftSignature) },
    rightSignature: { ...DEFAULT_DESIGN.rightSignature, ...asObject(d.rightSignature) },
  };
};

// --- Data helpers (used by the Certificates page) --------------------------
const idOf = (v) => String(v && typeof v === "object" ? v._id ?? v.id ?? "" : v ?? "");
const byId = (arr, id) => (id ? (arr || []).find((x) => idOf(x?._id) === idOf(id)) : undefined);

// Picks the template for a certificate: the one frozen on the certificate, else
// the course's template, else the first active template.
export const pickTemplate = (cert, { templates = [], batches = [], courses = [] } = {}) => {
  let t = byId(templates, cert?.snapshot?.templateId);
  if (!t) {
    const batch = byId(batches, cert?.batchId);
    const course = batch ? byId(courses, batch.courseId) : null;
    if (course?.certTemplateId) t = byId(templates, course.certTemplateId);
  }
  return t || templates.find((x) => x.isActive !== false) || templates[0] || null;
};

// Merges the certificate snapshot with live trainee / batch / course records so
// older certificates (issued before the snapshot carried these fields) render.
export const buildCertificateData = (cert, { trainees = [], batches = [], courses = [] } = {}) => {
  const snap = cert?.snapshot || {};
  const trainee = byId(trainees, cert?.traineeId) || {};
  const batch = byId(batches, cert?.batchId) || {};
  const course = byId(courses, batch.courseId) || {};
  const months = Number(course.durationMonths);
  return {
    certificateNo: snap.certificateNo || cert?.serialNo || "",
    traineeName: snap.traineeName || trainee.name || "",
    fatherName: snap.fatherName || trainee.fatherName || "",
    motherName: snap.motherName || trainee.motherName || "",
    dob: snap.dob || trainee.dob || "",
    courseTitle: snap.courseTitle || course.title || "",
    duration: snap.duration || (months > 0 ? `${months} Month${months === 1 ? "" : "s"}` : ""),
    batchCode: snap.batchCode || batch.code || "",
    issueDate: cert?.issueDate || cert?.createdAt || "",
    qrToken: cert?.qrToken || "",
  };
};

export const verifyUrlFor = (token) =>
  token ? `${window.location.origin}/verify/certificate/${encodeURIComponent(token)}` : "";

const fmtDate = (v) => {
  if (!v) return "";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
};

// --- Styles (scoped with the gc- prefix; also injected into the print frame) --
export const CERT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:wght@500;600;700&display=swap');
.gc-sheet{position:relative;width:${CERT_W}px;height:${CERT_H}px;box-sizing:border-box;overflow:hidden;background:#0b4744;color:#0b3b38;font-family:'Playfair Display','Palatino Linotype','Book Antiqua',Georgia,serif;-webkit-print-color-adjust:exact;print-color-adjust:exact;text-align:left}
.gc-sheet *{box-sizing:border-box}
.gc-paper{position:absolute;inset:14px;background:#fffdf6;border:3px solid #c9a24a}
.gc-line-a{position:absolute;inset:26px;border:1.5px solid #c9a24a}
.gc-line-b{position:absolute;inset:32px;border:1px solid rgba(11,71,68,.55)}
.gc-corner{position:absolute;width:16px;height:16px;background:#c9a24a;transform:rotate(45deg)}
.gc-wm{position:absolute;left:50%;top:51%;width:480px;height:480px;transform:translate(-50%,-50%);object-fit:contain;pointer-events:none}
.gc-certno{position:absolute;top:44px;right:62px;font-size:13px;letter-spacing:.5px;font-weight:600;color:#0b3b38}
.gc-certno b{color:#9a7418;font-weight:700}
.gc-logo{position:absolute;top:66px;width:108px;height:108px;object-fit:contain}
.gc-logo-l{left:62px}.gc-logo-r{right:62px}
.gc-ph{display:flex;align-items:center;justify-content:center;text-align:center;border:1.5px dashed #c9a24a;color:#9a7418;font-size:12px;line-height:1.3;padding:6px}
.gc-head{position:absolute;left:190px;right:190px;top:62px;text-align:center}
.gc-org{font-size:21px;font-weight:700;line-height:1.25;letter-spacing:.4px;color:#0b4744}
.gc-proj{margin-top:6px;font-size:14px;font-style:italic;line-height:1.3;color:#9a7418}
.gc-div{position:absolute;left:150px;right:150px;top:188px;height:12px;display:flex;align-items:center;gap:10px}
.gc-div i{flex:1;height:1.5px;background:linear-gradient(90deg,transparent,#c9a24a,transparent)}
.gc-div b{width:9px;height:9px;background:#c9a24a;transform:rotate(45deg)}
.gc-title{position:absolute;left:0;right:0;top:208px;text-align:center;font-size:38px;font-weight:700;letter-spacing:5px;color:#0b4744}
.gc-pre{position:absolute;left:0;right:0;top:264px;text-align:center;font-size:16px;font-style:italic;color:#9a7418}
.gc-name{position:absolute;left:150px;right:150px;top:286px;text-align:center;white-space:nowrap;overflow:hidden;font-family:'Great Vibes','Playfair Display',Georgia,serif;font-weight:400;line-height:1.2;color:#093533;border-bottom:1.5px solid #c9a24a;padding-bottom:2px}
.gc-fam{position:absolute;left:90px;right:90px;top:382px;display:flex;justify-content:space-between;gap:20px}
.gc-fam div{flex:1;text-align:center}
.gc-fam small{display:block;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9a7418}
.gc-fam span{display:block;margin-top:3px;font-size:17px;font-weight:600;color:#0b3b38}
.gc-mid{position:absolute;left:0;right:0;top:442px;text-align:center;font-size:16px;font-style:italic;color:#9a7418}
.gc-course{position:absolute;left:110px;right:110px;top:468px;text-align:center;font-weight:700;line-height:1.2;color:#0b4744}
.gc-meta{position:absolute;left:0;right:0;top:552px;text-align:center;font-size:15px;color:#0b3b38}
.gc-meta b{color:#9a7418;font-weight:600}
.gc-sig{position:absolute;bottom:62px;width:270px;text-align:center}
.gc-sig-l{left:92px}.gc-sig-r{right:92px}
.gc-sig-img{height:58px;display:flex;align-items:flex-end;justify-content:center}
.gc-sig-img img{max-height:58px;max-width:220px;object-fit:contain}
.gc-sig-line{border-top:1.5px solid #0b4744;margin-top:4px;padding-top:6px}
.gc-sig-name{font-size:15px;font-weight:700;color:#0b3b38;min-height:18px}
.gc-sig-title{font-size:13px;font-style:italic;color:#9a7418}
.gc-qr{position:absolute;left:50%;bottom:54px;transform:translateX(-50%);width:160px;text-align:center}
.gc-qr img{width:92px;height:92px;display:block;margin:0 auto;padding:4px;background:#fff;border:1.5px solid #c9a24a}
.gc-qr small{display:block;margin-top:4px;font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#0b4744}
.gc-qr em{display:block;margin-top:2px;font-style:normal;font-family:monospace;font-size:7px;line-height:1.2;color:#5b6b68;word-break:break-all}
`;

function Signature({ side, sig }) {
  return (
    <div className={`gc-sig gc-sig-${side}`}>
      <div className="gc-sig-img">{sig.image ? <img src={sig.image} alt="" /> : null}</div>
      <div className="gc-sig-line">
        <div className="gc-sig-name">{sig.name || "\u00A0"}</div>
        <div className="gc-sig-title">{sig.title}</div>
      </div>
    </div>
  );
}

function Sheet({ design, data, qrUrl, verifyCode, placeholders, innerRef, style }) {
  const d = normalizeDesign(design);
  const course = [data.courseTitle, data.duration].filter(Boolean).join(" — ");
  const meta = [
    data.batchCode && ["Batch", data.batchCode],
    data.duration && ["Duration", data.duration],
    data.issueDate && ["Issued", fmtDate(data.issueDate)],
  ].filter(Boolean);
  const name = data.traineeName || "";
  const nameSize = name.length > 40 ? 34 : name.length > 30 ? 42 : name.length > 22 ? 52 : 60;
  const courseSize = course.length > 70 ? 22 : course.length > 48 ? 25 : 29;

  return (
    <div className="gc-sheet" ref={innerRef} style={style}>
      <div className="gc-paper" />
      <div className="gc-line-a" />
      <div className="gc-line-b" />
      <span className="gc-corner" style={{ top: 18, left: 18 }} />
      <span className="gc-corner" style={{ top: 18, right: 18 }} />
      <span className="gc-corner" style={{ bottom: 18, left: 18 }} />
      <span className="gc-corner" style={{ bottom: 18, right: 18 }} />

      {d.watermarkLogo ? <img className="gc-wm" src={d.watermarkLogo} alt="" style={{ opacity: d.watermarkOpacity / 100 }} /> : null}

      {data.certificateNo ? <div className="gc-certno">Certificate No.: <b>{data.certificateNo}</b></div> : null}

      {d.leftLogo ? <img className="gc-logo gc-logo-l" src={d.leftLogo} alt="" /> : placeholders ? <div className="gc-logo gc-logo-l gc-ph">GBSKS Logo</div> : null}
      {d.rightLogo ? <img className="gc-logo gc-logo-r" src={d.rightLogo} alt="" /> : placeholders ? <div className="gc-logo gc-logo-r gc-ph">Austrian Doctors Logo</div> : null}

      <div className="gc-head">
        <div className="gc-org">{d.orgTitle}</div>
        <div className="gc-proj">{d.projectSubtitle}</div>
      </div>

      <div className="gc-div"><i /><b /><i /></div>
      <div className="gc-title">CERTIFICATE OF COMPLETION</div>
      <div className="gc-pre">This certificate is proudly presented to</div>
      <div className="gc-name" style={{ fontSize: nameSize }}>{name || "\u00A0"}</div>

      <div className="gc-fam">
        <div><small>Father&rsquo;s Name</small><span>{data.fatherName || "—"}</span></div>
        <div><small>Mother&rsquo;s Name</small><span>{data.motherName || "—"}</span></div>
        <div><small>Date of Birth</small><span>{fmtDate(data.dob) || "—"}</span></div>
      </div>

      <div className="gc-mid">has successfully completed the course</div>
      <div className="gc-course" style={{ fontSize: courseSize }}>{course || "—"}</div>
      <div className="gc-meta">
        {meta.map(([k, v], i) => (
          <span key={k}>{i > 0 ? "  •  " : ""}<b>{k}:</b> {v}</span>
        ))}
      </div>

      <Signature side="l" sig={d.leftSignature} />
      <div className="gc-qr">
        {qrUrl ? <img src={qrUrl} alt="Verification QR code" /> : null}
        <small>Scan to verify</small>
        {verifyCode ? <em>{verifyCode}</em> : null}
      </div>
      <Signature side="r" sig={d.rightSignature} />
    </div>
  );
}

export default function CertificateCanvas({ design, data, verifyUrl = "", placeholders = false, innerRef, className = "" }) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(0.5);
  const [qrUrl, setQrUrl] = useState("");

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => { if (el.clientWidth) setScale(el.clientWidth / CERT_W); };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!verifyUrl) { setQrUrl(""); return undefined; }
    let live = true;
    QRCode.toDataURL(verifyUrl, { width: 240, margin: 1, color: { dark: "#093533", light: "#ffffff" } })
      .then((u) => { if (live) setQrUrl(u); })
      .catch(() => { if (live) setQrUrl(""); });
    return () => { live = false; };
  }, [verifyUrl]);

  const code = verifyUrl ? decodeURIComponent(verifyUrl.split("/").pop() || "") : "";

  return (
    <div
      ref={wrapRef}
      className={`aspect-[1.414/1] relative w-full overflow-hidden rounded-sm shadow-md ${className}`}
      style={{ aspectRatio: `${CERT_W} / ${CERT_H}` }}
    >
      <style>{CERT_CSS}</style>
      <Sheet
        design={design}
        data={data || {}}
        qrUrl={qrUrl}
        verifyCode={code && code.length <= 48 ? code : ""}
        placeholders={placeholders}
        innerRef={innerRef}
        style={{ position: "absolute", top: 0, left: 0, transform: `scale(${scale})`, transformOrigin: "top left" }}
      />
    </div>
  );
}

// 1-click A4 landscape print / "Save as PDF". Prints a clone of the sheet inside
// a hidden iframe so the rest of the app (modals, sidebar) never appears.
export const printCertificate = async (sheetEl) => {
  if (!sheetEl || typeof document === "undefined") return;
  const clone = sheetEl.cloneNode(true);
  clone.style.transform = "none";

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(iframe);
  const win = iframe.contentWindow;
  const doc = win.document;
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>Certificate</title><style>${CERT_CSS}
@page{size:A4 landscape;margin:0}
html,body{margin:0;padding:0;background:#fff}
.gc-page{position:relative;width:297mm;height:210mm;overflow:hidden}
</style></head><body><div class="gc-page"></div></body></html>`);
  doc.close();
  doc.querySelector(".gc-page").appendChild(doc.importNode(clone, true));

  await Promise.all(
    Array.from(doc.images).map((img) => (img.complete ? null : new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; }))),
  );
  try { await Promise.race([doc.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]); } catch { /* fonts are optional */ }

  win.focus();
  win.print();
  setTimeout(() => iframe.remove(), 60000);
};
