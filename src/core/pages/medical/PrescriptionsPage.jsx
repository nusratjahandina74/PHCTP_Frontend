import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const STATUS = ["active", "dispensed", "completed", "cancelled"];

// Digital prescription (Rx). Line items are embedded medicine rows — entered
// here as a small JSON array so any number of medicines can be prescribed
// without hard-coding a fixed number of fields.
export default function PrescriptionsPage() {
  return (
    <ResourceManager
      title="Prescriptions"
      subtitle="Digital prescriptions (Rx) issued by doctors"
      itemLabel="prescription"
      createLabel="Write prescription"
      searchPlaceholder="Search prescriptions…"
      resource={api.medical.prescriptions}
      filters={[{ name: "status", label: "All statuses", options: STATUS }]}
      defaults={{ status: "active", isActive: true }}
      fields={[
        { name: "patientId", label: "Patient", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.patients.list({ limit: 200 }) },
        { name: "doctorId", label: "Doctor", type: "ref", col: true, optionLabel: "name", load: () => api.medical.doctors.list({ limit: 200 }) },
        { name: "visitId", label: "OPD visit", type: "ref", col: true, optionLabel: "diagnosis", load: () => api.medical.opdVisits.list({ limit: 200 }) },
        { name: "admissionId", label: "IPD admission", type: "ref", optionLabel: "diagnosis", load: () => api.medical.ipdAdmissions.list({ limit: 200 }) },
        { name: "followUp", label: "Follow-up date", type: "date" },
        { name: "status", label: "Status", type: "select", options: STATUS, col: true },
        { name: "items", label: "Medicines (JSON array)", type: "json", span: "full", placeholder: '[ { "name": "Napa", "dose": "1 tablet", "frequency": "3 times/day", "duration": "5 days", "qty": 15 } ]' },
        { name: "advice", label: "Advice", type: "textarea", span: "full" },
        { name: "isActive", label: "Active", type: "boolean" },
      ]}
    />
  );
}
