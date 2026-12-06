import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const STATUS = ["booked", "checked-in", "done", "cancelled", "no-show"];
const TYPES = ["OPD", "IPD"];

export default function AppointmentsPage() {
  return (
    <ResourceManager
      title="Appointments"
      subtitle="OPD / IPD doctor appointments"
      itemLabel="appointment"
      searchPlaceholder="Search by serial no…"
      resource={api.medical.appointments}
      filters={[
        { name: "type", label: "All types", options: TYPES },
        { name: "status", label: "All statuses", options: STATUS },
      ]}
      defaults={{ type: "OPD", status: "booked", date: new Date().toISOString().slice(0, 16) }}
      fields={[
        { name: "serialNo", label: "Serial no", col: true, placeholder: "Auto if blank" },
        { name: "patientId", label: "Patient", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.patients.list({ limit: 200 }) },
        { name: "doctorId", label: "Doctor", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.doctors.list({ limit: 200 }) },
        { name: "date", label: "Date & time", type: "datetime", col: true },
        { name: "slot", label: "Slot" },
        { name: "type", label: "Type", type: "select", options: TYPES, col: true },
        { name: "status", label: "Status", type: "select", options: STATUS, col: true },
        { name: "reason", label: "Reason", type: "textarea", span: "full" },
      ]}
    />
  );
}
