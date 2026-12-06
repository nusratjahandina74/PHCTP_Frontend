import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const STATUS = ["waiting", "in-consultation", "done", "cancelled"];

export default function OpdPage() {
  return (
    <ResourceManager
      title="OPD Visits"
      subtitle="Out-patient consultations, diagnosis and advice"
      itemLabel="OPD visit"
      searchPlaceholder="Search by symptoms or diagnosis…"
      resource={api.medical.opdVisits}
      filters={[{ name: "status", label: "All statuses", options: STATUS }]}
      defaults={{ status: "waiting", visitDate: new Date().toISOString().slice(0, 10) }}
      fields={[
        { name: "visitDate", label: "Visit date", type: "date", col: true },
        { name: "patientId", label: "Patient", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.patients.list({ limit: 200 }) },
        { name: "doctorId", label: "Doctor", type: "ref", col: true, optionLabel: "name", load: () => api.medical.doctors.list({ limit: 200 }) },
        { name: "appointmentId", label: "Appointment", type: "ref", optionLabel: "serialNo", load: () => api.medical.appointments.list({ limit: 200 }) },
        { name: "fee", label: "Fee", type: "money", col: true, min: 0 },
        { name: "status", label: "Status", type: "select", options: STATUS, col: true },
        { name: "symptoms", label: "Symptoms", type: "textarea", span: "full" },
        { name: "diagnosis", label: "Diagnosis", type: "textarea", span: "full" },
        { name: "advice", label: "Advice", type: "textarea", span: "full" },
        { name: "isActive", label: "Active", type: "boolean" },
      ]}
    />
  );
}
