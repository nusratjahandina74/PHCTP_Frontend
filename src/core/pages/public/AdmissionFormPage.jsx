import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Plus, Printer, Send, X } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { FormField, Modal, Select, Textarea, useToast } from "../../components/common.jsx";
import ImageUploader from "../../components/ImageUploader.jsx";
import { AdmissionFormPrintView } from "../../components/AdmissionFormPHCTP.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// PHCTP online Admission Form. Mirrors the exact official paper layout: header
// with logo / project titles / passport photo, a Form-No / Batch-No meta row,
// the 12 personal-information fields, the 5-column education table with
// JSC/SSC/HSC/Honours/Others seed rows, and the trade selection loaded live
// from GET /courses. Submits to POST /public/applications as a
// "training-enrollment" application; a live A4 "Preview / Print" view is
// available through AdmissionFormPrintView.
// ---------------------------------------------------------------------------

const EDU_HEADERS = ["Name of Exam", "Name of Institute", "Group", "Result", "Passing Year"];
const EDU_SEED = ["JSC", "SSC", "HSC", "Honours", "Others"];

const genFormNo = () => `PHCTP/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`;

const emptyEducation = () =>
  EDU_SEED.map((exam) => ({ exam, institute: "", group: "", result: "", year: "" }));

export default function AdmissionFormPage() {
  const toast = useToast();
  const { org } = useOrgConfig();
  const [params] = useSearchParams();

  const [formNo, setFormNo] = useState(genFormNo);
  const [batchNo, setBatchNo] = useState("");
  const [d, setD] = useState({
    nameEn: "", nameBn: "", motherEn: "", motherBn: "", fatherEn: "", fatherBn: "",
    presentAddress: "", permanentAddress: "", phonePrimary: "", phoneSecondary: "",
    nationality: "Bangladeshi", nationalityOther: "", nid: "", occupation: "",
    otherQualification: "", tradeName: "", tradeCustom: "", photo: "",
  });
  const [education, setEducation] = useState(emptyEducation);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState(params.get("course") || "");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    pub.get("/courses")
      .then(({ data }) => setCourses(data.items || []))
      .catch(() => setCourses([]));
  }, []);

  const set = (key, value) => setD((prev) => ({ ...prev, [key]: value }));

  const setEdu = (i, key, value) =>
    setEducation((rows) => rows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));
  const addEdu = () => setEducation((rows) => [...rows, { exam: "", institute: "", group: "", result: "", year: "" }]);
  const removeEdu = (i) => setEducation((rows) => rows.filter((_, idx) => idx !== i));

  const onTradeChange = (value) => {
    if (value === "Others") { set("tradeName", "Others"); setCourseId(""); }
    else { set("tradeName", ""); setCourseId(value); }
  };
  const courseTitle = courses.find((c) => c._id === courseId)?.title || "";
  const effectiveTradeName = d.tradeName === "Others" ? "Others" : courseTitle;

  const buildPayload = () => ({
    nameEn: d.nameEn,
    nameBn: d.nameBn,
    motherEn: d.motherEn,
    motherBn: d.motherBn,
    fatherEn: d.fatherEn,
    fatherBn: d.fatherBn,
    presentAddress: d.presentAddress,
    permanentAddress: d.permanentAddress,
    phonePrimary: d.phonePrimary,
    phoneSecondary: d.phoneSecondary,
    nationality: d.nationality,
    nationalityOther: d.nationalityOther,
    nid: d.nid,
    occupation: d.occupation,
    otherQualification: d.otherQualification,
    tradeName: effectiveTradeName,
    tradeCustom: d.tradeCustom,
    education,
    formNo,
    batchNo,
    photo: d.photo,
  });

  const submit = async (e) => {
    e.preventDefault();
    if (!d.nameEn.trim()) { toast.error("Name of Applicant (English) is required."); return; }
    setSaving(true);
    try {
      const { data } = await pub.post("/applications", {
        type: "training-enrollment",
        name: d.nameEn.trim(),
        phone: d.phonePrimary,
        email: "",
        projectKey: "training",
        courseId: courseId || null,
        message: "",
        payload: buildPayload(),
      });
      setDone(true);
      toast.success(data?.message || "Admission form submitted.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not submit the admission form. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold">Admission form submitted</h1>
        <p className="mt-2 text-muted-foreground">Thank you. Our team will contact you shortly to complete the process.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => { setDone(false); setFormNo(genFormNo()); setBatchNo(""); setD((prev) => ({ ...prev, nameEn: "" })); setEducation(emptyEducation()); }}>
            Submit another
          </Button>
          <Button asChild variant="outline"><Link to="/site">Back to home</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold">Admission Form</h1>
        <p className="mt-2 text-muted-foreground">Vocational Training Project — complete the official admission form online.</p>
      </div>

      <Card className="p-6">
        <form onSubmit={submit} className="space-y-6">
          {/* HEADER ROW — logo · org titles · passport photo */}
          <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-start">
            <div className="flex w-20 justify-center">
              {org?.logoUrl ? (
                <img src={org.logoUrl} alt={org?.name || "logo"} className="h-16 w-16 object-contain" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded border text-xs font-bold">
                  {(org?.shortName || "GB").slice(0, 2)}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 text-center">
              <div className="text-sm font-bold uppercase leading-tight">Glory Bandhu-Protim Samaj Kallayan Sangstha</div>
              <div className="text-xs font-semibold uppercase leading-tight">Vocational Training Project</div>
              <div className="mt-1 text-base font-bold uppercase underline">Admission Form</div>
            </div>
            <div className="w-full sm:w-52">
              <div className="text-xs font-medium text-muted-foreground mb-1">Passport Size Photo</div>
              <ImageUploader value={d.photo} onChange={(url) => set("photo", url)} folder="general" label="Applicant photo" />
            </div>
          </div>

          {/* META ROW */}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Form No.">
              <Input value={formNo} onChange={(e) => setFormNo(e.target.value)} placeholder="PHCTP/YYYY/NNNN" />
            </FormField>
            <FormField label="Batch No.">
              <Input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} placeholder="Batch number" />
            </FormField>
          </div>

          {/* SECTION 1 — PERSONAL INFORMATION */}
          <div>
            <div className="mb-3 border-b pb-1 text-sm font-bold uppercase">Section 1 — Personal Information</div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="01. Name of Applicant (English)" required>
                <Input value={d.nameEn} onChange={(e) => set("nameEn", e.target.value)} placeholder="Full name in English" />
              </FormField>
              <FormField label="02. Name of Applicant (Bangla)">
                <Input value={d.nameBn} onChange={(e) => set("nameBn", e.target.value)} placeholder="বাংলায় নাম" />
              </FormField>
              <FormField label="03. Mother's Name (English)">
                <Input value={d.motherEn} onChange={(e) => set("motherEn", e.target.value)} />
              </FormField>
              <FormField label="04. Mother's Name (Bangla)">
                <Input value={d.motherBn} onChange={(e) => set("motherBn", e.target.value)} />
              </FormField>
              <FormField label="05. Father's Name (English)">
                <Input value={d.fatherEn} onChange={(e) => set("fatherEn", e.target.value)} />
              </FormField>
              <FormField label="06. Father's Name (Bangla)">
                <Input value={d.fatherBn} onChange={(e) => set("fatherBn", e.target.value)} />
              </FormField>
              <FormField label="07. Present Address">
                <Textarea rows={2} value={d.presentAddress} onChange={(e) => set("presentAddress", e.target.value)} />
              </FormField>
              <FormField label="08. Permanent Address">
                <Textarea rows={2} value={d.permanentAddress} onChange={(e) => set("permanentAddress", e.target.value)} />
              </FormField>
              <FormField label="09. Contact Number (Active)" className="sm:col-span-2">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input value={d.phonePrimary} onChange={(e) => set("phonePrimary", e.target.value)} placeholder="1. Primary — 01XXXXXXXXX" />
                  <Input value={d.phoneSecondary} onChange={(e) => set("phoneSecondary", e.target.value)} placeholder="2. Secondary (optional)" />
                </div>
              </FormField>
              <FormField label="10. Nationality" required>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="radio" name="nationality" value="Bangladeshi" checked={d.nationality === "Bangladeshi"} onChange={() => set("nationality", "Bangladeshi")} />
                    Bangladeshi
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="radio" name="nationality" value="Others" checked={d.nationality === "Others"} onChange={() => set("nationality", "Others")} />
                    Others
                  </label>
                  {d.nationality === "Others" && (
                    <Input
                      value={d.nationalityOther}
                      onChange={(e) => set("nationalityOther", e.target.value)}
                      placeholder="Please specify"
                      className="w-full sm:w-48"
                    />
                  )}
                </div>
              </FormField>
              <FormField label="11. NID / Birth Number">
                <Input value={d.nid} onChange={(e) => set("nid", e.target.value)} />
              </FormField>
              <FormField label="12. Occupation">
                <Input value={d.occupation} onChange={(e) => set("occupation", e.target.value)} />
              </FormField>
            </div>
          </div>

          {/* SECTION 2 — EDUCATIONAL QUALIFICATION DETAILS */}
          <div>
            <div className="mb-3 border-b pb-1 text-sm font-bold uppercase">Section 2 — Educational Qualification Details</div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    {EDU_HEADERS.map((h) => (
                      <th key={h} className="px-1 pb-1 text-xs font-medium text-muted-foreground">{h}</th>
                    ))}
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {education.map((row, i) => (
                    <tr key={i}>
                      <td className="p-1"><Input className="h-8" value={row.exam} onChange={(e) => setEdu(i, "exam", e.target.value)} /></td>
                      <td className="p-1"><Input className="h-8" value={row.institute} onChange={(e) => setEdu(i, "institute", e.target.value)} /></td>
                      <td className="p-1"><Input className="h-8" value={row.group} onChange={(e) => setEdu(i, "group", e.target.value)} /></td>
                      <td className="p-1"><Input className="h-8" value={row.result} onChange={(e) => setEdu(i, "result", e.target.value)} /></td>
                      <td className="p-1"><Input className="h-8" value={row.year} onChange={(e) => setEdu(i, "year", e.target.value)} /></td>
                      <td className="p-1 text-right">
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeEdu(i)} title="Remove row">
                          <X className="h-4 w-4 text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button type="button" variant="outline" size="sm" className="mt-2" onClick={addEdu}>
              <Plus className="h-4 w-4" /> Add Row
            </Button>
          </div>

          {/* BOTTOM — other qualification & trade */}
          <div className="grid gap-4">
            <FormField label="Other Qualification (Optional)">
              <Textarea rows={2} value={d.otherQualification} onChange={(e) => set("otherQualification", e.target.value)} />
            </FormField>
            <FormField label="Name of Trade (Willing to join)" hint={courses.length === 0 ? "No courses are published yet." : undefined}>
              <Select value={d.tradeName === "Others" ? "Others" : courseId} onChange={(e) => onTradeChange(e.target.value)}>
                <option value="">Select a trade / course</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.title}{c.code ? ` (${c.code})` : ""}</option>
                ))}
                <option value="Others">Others</option>
              </Select>
            </FormField>
            {d.tradeName === "Others" && (
              <FormField label="Specify trade">
                <Input value={d.tradeCustom} onChange={(e) => set("tradeCustom", e.target.value)} placeholder="Please specify the trade" />
              </FormField>
            )}
          </div>

          {/* ACTIONS */}
          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row">
            <Button type="submit" disabled={saving} className="sm:flex-1">
              <Send className="h-4 w-4" /> {saving ? "Submitting…" : "Submit admission form"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setShowPreview(true)}>
              <Printer className="h-4 w-4" /> Preview / Print
            </Button>
          </div>
        </form>
      </Card>

      <Modal
        open={showPreview}
        onClose={() => setShowPreview(false)}
        title="Admission form preview"
        description="Use the Print button to print the official A4 admission form."
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowPreview(false)}>Close</Button>
            <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
          </>
        }
      >
        <div className="overflow-visible">
          <AdmissionFormPrintView
            application={{ name: d.nameEn, phone: d.phonePrimary, payload: buildPayload() }}
            org={org}
          />
        </div>
      </Modal>
    </div>
  );
}
