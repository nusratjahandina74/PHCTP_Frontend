import { useEffect, useMemo, useState } from "react";
import { Stethoscope, Search, CalendarPlus, Award, BadgeCheck, Building2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Badge } from "../../../components/ui/badge";
import { Loading, EmptyState, Modal, FormField, Select, Textarea, useToast } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// Doctor directory + online appointment booking. The doctor list, branches and
// the submitted application all flow through the public API; nothing is hard-
// coded. Booking creates a PublicApplication of type "doctor-appointment".
// ---------------------------------------------------------------------------

const emptyForm = { name: "", phone: "", branchId: "", doctorId: "", preferredDate: "", message: "" };

export default function DoctorsPage() {
  const { money } = useOrgConfig();
  const toast = useToast();
  const [doctors, setDoctors] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [spec, setSpec] = useState("");
  const [branch, setBranch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([pub.get("/doctors"), pub.get("/branches")])
      .then(([d, b]) => {
        setDoctors(d.data.items || []);
        setBranches(b.data.items || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const branchName = (id) => branches.find((b) => b._id === id)?.name || "";
  const specs = useMemo(() => [...new Set(doctors.map((d) => d.specialization).filter(Boolean))], [doctors]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return doctors.filter((d) => {
      if (spec && d.specialization !== spec) return false;
      if (branch && d.branchId !== branch) return false;
      if (needle && !`${d.name} ${d.specialization || ""} ${d.qualification || ""}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [doctors, q, spec, branch]);

  const openBooking = (doctor) => {
    setForm({ ...emptyForm, doctorId: doctor?._id || "", branchId: doctor?.branchId || "" });
    setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone) { toast.error("Name and phone are required."); return; }
    setSaving(true);
    try {
      const { data } = await pub.post("/applications", {
        type: "doctor-appointment",
        projectKey: "medical",
        name: form.name,
        phone: form.phone,
        branchId: form.branchId || null,
        doctorId: form.doctorId || null,
        preferredDate: form.preferredDate || null,
        message: form.message,
      });
      toast.success(data?.message || "Appointment request submitted.");
      setOpen(false);
      setForm(emptyForm);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not submit the request. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading doctors…" />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Find a Doctor</h1>
          <p className="text-muted-foreground mt-1">Browse our physicians and request an appointment online.</p>
        </div>
        <Button onClick={() => openBooking(null)}><CalendarPlus className="h-4 w-4" /> Book appointment</Button>
      </div>

      <div className="flex flex-wrap gap-3 mb-8">
        <div className="relative flex-1 min-w-[14rem]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or speciality…" className="pl-8" />
        </div>
        <Select value={spec} onChange={(e) => setSpec(e.target.value)} className="w-full sm:w-56">
          <option value="">All specialities</option>
          {specs.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select value={branch} onChange={(e) => setBranch(e.target.value)} className="w-full sm:w-56">
          <option value="">All branches</option>
          {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No doctors found" message="Try another speciality, branch, or search term." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((d) => (
            <Card key={d._id} className="p-5 flex flex-col">
              <div className="flex items-start gap-3">
                <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Stethoscope className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold truncate">{d.name}</h3>
                  <p className="text-sm text-primary truncate">{d.specialization}</p>
                </div>
              </div>
              {d.qualification && <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5"><Award className="h-3.5 w-3.5" /> {d.qualification}</p>}
              {d.regNo && <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5"><BadgeCheck className="h-3.5 w-3.5" /> BMDC {d.regNo}</p>}
              {branchName(d.branchId) && <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> {branchName(d.branchId)}</p>}
              <div className="mt-4 flex items-center justify-between">
                {d.consultationFee ? <span className="font-medium text-primary">{money(d.consultationFee)}</span> : <span />}
                <Button size="sm" variant="outline" onClick={() => openBooking(d)}>Book</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Request an appointment"
        description="We will confirm your appointment slot by phone."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} type="button">Cancel</Button>
            <Button onClick={submit} disabled={saving}>{saving ? "Submitting…" : "Submit request"}</Button>
          </>
        }
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Full name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Patient name" />
            </FormField>
            <FormField label="Phone" required>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" />
            </FormField>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Doctor">
              <Select value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                <option value="">Any available doctor</option>
                {doctors.map((d) => <option key={d._id} value={d._id}>{d.name}{d.specialization ? ` — ${d.specialization}` : ""}</option>)}
              </Select>
            </FormField>
            <FormField label="Branch">
              <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                <option value="">Select branch</option>
                {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
              </Select>
            </FormField>
          </div>
          <FormField label="Preferred date">
            <Input type="date" value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} />
          </FormField>
          <FormField label="Reason / message">
            <Textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Briefly describe your symptoms or reason for the visit." />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
