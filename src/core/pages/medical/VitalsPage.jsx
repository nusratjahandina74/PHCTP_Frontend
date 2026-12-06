import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

// Nurse-recorded patient vitals. Each row belongs to a patient (and optionally
// an IPD admission) and is scoped to the nurse's own branch by the backend.
export default function VitalsPage() {
  return (
    <ResourceManager
      title="Nurse Vitals"
      subtitle="Record patient vitals — temperature, blood pressure, pulse and SpO₂"
      itemLabel="vital record"
      createLabel="Record vitals"
      searchPlaceholder="Search vitals…"
      resource={api.medical.vitals}
      defaults={{ recordedAt: new Date().toISOString().slice(0, 16), isActive: true }}
      fields={[
        { name: "patientId", label: "Patient", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.patients.list({ limit: 200 }) },
        { name: "admissionId", label: "IPD admission", type: "ref", col: true, optionLabel: "diagnosis", load: () => api.medical.ipdAdmissions.list({ limit: 200 }) },
        { name: "recordedAt", label: "Recorded at", type: "datetime", col: true },
        { name: "temperature", label: "Temperature (°C)", type: "number", step: "0.1", col: true },
        { name: "bpSystolic", label: "BP systolic", type: "number", col: true },
        { name: "bpDiastolic", label: "BP diastolic", type: "number", col: true },
        { name: "pulse", label: "Pulse (bpm)", type: "number" },
        { name: "spo2", label: "SpO₂ (%)", type: "number" },
        { name: "weight", label: "Weight (kg)", type: "number", step: "0.1" },
        { name: "height", label: "Height (cm)", type: "number", step: "0.1" },
        { name: "isActive", label: "Active", type: "boolean" },
      ]}
    />
  );
}
