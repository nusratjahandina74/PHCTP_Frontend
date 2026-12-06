import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, ClipboardList, Send } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Loading, FormField, Select, Textarea, useToast } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";

// ---------------------------------------------------------------------------
// Unified online application form (school admission, training enrolment,
// doctor appointment, volunteer, general enquiry). Course / doctor / branch
// options are all loaded live; the submission is a PublicApplication.
// ---------------------------------------------------------------------------

const TYPES = [
  { value: "school-admission", label: "School Admission", project: "school" },
  { value: "training-enrollment", label: "Course Enrolment (Training)", project: "training" },
  { value: "doctor-appointment", label: "Doctor Appointment", project: "medical" },
  { value: "volunteer", label: "Volunteer with us", project: "general" },
  { value: "general", label: "General enquiry", project: "general" },
];

export default function ApplyPage() {
  const toast = useToast();
  const [params] = useSearchParams();
  const initialType = params.get("type") || "school-admission";
  const initialProject = params.get("project") || "";

  const [form, setForm] = useState({
    type: initialType,
    name: "",
    phone: "",
    email: "",
    projectKey: initialProject || (TYPES.find((t) => t.value === initialType)?.project || "general"),
    branchId: "",
    courseId: params.get("course") || "",
    doctorId: "",
    preferredDate: "",
    message: "",
  });
  const [branches, setBranches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    Promise.all([
      pub.get("/branches").catch(() => ({ data: { items: [] } })),
      pub.get("/courses").catch(() => ({ data: { items: [] } })),
      pub.get("/doctors").catch(() => ({ data: { items: [] } })),
    ]).then(([b, c, d]) => {
      setBranches(b.data.items || []);
      setCourses(c.data.items || []);
      setDoctors(d.data.items || []);
    }).finally(() => setLoading(false));
  }, []);

  const showCourses = form.type === "training-enrollment";
  const showDoctors = form.type === "doctor-appointment";

  const changeType = (value) => {
    const t = TYPES.find((x) => x.value === value);
    setForm((f) => ({ ...f, type: value, projectKey: t?.project || "general", courseId: "", doctorId: "" }));
  };

  // Doctors/branches can be filtered by the chosen branch for a cleaner form.
  const doctorOptions = useMemo(
    () => (form.branchId ? doctors.filter((d) => !d.branchId || d.branchId === form.branchId) : doctors),
    [doctors, form.branchId],
  );

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone) { toast.error("Name and phone are required."); return; }
    setSaving(true);
    try {
      const { data } = await pub.post("/applications", {
        type: form.type,
        name: form.name,
        phone: form.phone,
        email: form.email,
        projectKey: form.projectKey,
        branchId: form.branchId || null,
        courseId: showCourses ? (form.courseId || null) : null,
        doctorId: showDoctors ? (form.doctorId || null) : null,
        preferredDate: form.preferredDate || null,
        message: form.message,
      });
      setDone(true);
      toast.success(data?.message || "Application submitted.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not submit the application. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading application form…" />;

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold">Application submitted</h1>
        <p className="text-muted-foreground mt-2">Thank you. Our team will contact you shortly to complete the process.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => setDone(false)}>Submit another</Button>
          <Button asChild variant="outline"><Link to="/site">Back to home</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="text-center mb-8">
        <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
          <ClipboardList className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-bold">Online Application</h1>
        <p className="text-muted-foreground mt-2">Apply for school admission, a training course, or a doctor appointment — all in one place.</p>
      </div>

      <Card className="p-6">
        <form onSubmit={submit} className="space-y-4">
          <FormField label="I want to apply for" required>
            <Select value={form.type} onChange={(e) => changeType(e.target.value)}>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
          </FormField>

          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Full name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Applicant name" /></FormField>
            <FormField label="Phone" required><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" /></FormField>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></FormField>
            <FormField label="Preferred branch">
              <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                <option value="">Select a branch</option>
                {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
              </Select>
            </FormField>
          </div>

          {showCourses && (
            <FormField label="Course" required hint={courses.length === 0 ? "No courses are published yet." : undefined}>
              <Select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                <option value="">Select a course</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.title}{c.code ? ` (${c.code})` : ""}</option>)}
              </Select>
            </FormField>
          )}

          {showDoctors && (
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Doctor">
                <Select value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                  <option value="">Any available doctor</option>
                  {doctorOptions.map((d) => <option key={d._id} value={d._id}>{d.name}{d.specialization ? ` — ${d.specialization}` : ""}</option>)}
                </Select>
              </FormField>
              <FormField label="Preferred date">
                <Input type="date" value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} />
              </FormField>
            </div>
          )}

          <FormField label="Message / additional details">
            <Textarea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us anything relevant to your application…" />
          </FormField>

          <Button type="submit" disabled={saving} className="w-full">
            <Send className="h-4 w-4" /> {saving ? "Submitting…" : "Submit application"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
