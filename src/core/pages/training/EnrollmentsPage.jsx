import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const STATUS = ["enrolled", "active", "completed", "dropped"];

export default function EnrollmentsPage() {
  return (
    <ResourceManager
      title="Enrollments"
      subtitle="Link trainees to the batches they attend"
      itemLabel="enrollment"
      searchPlaceholder="Search enrollments…"
      resource={api.training.enrollments}
      filters={[{ name: "status", label: "All statuses", options: STATUS }]}
      defaults={{ status: "enrolled", isActive: true }}
      fields={[
        { name: "traineeId", label: "Trainee", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.training.trainees.list({ limit: 100 }) },
        { name: "batchId", label: "Batch", type: "ref", required: true, col: true, optionLabel: "code", load: () => api.training.batches.list({ limit: 100 }) },
        { name: "status", label: "Status", type: "select", options: STATUS, col: true },
        { name: "admittedAt", label: "Enrolled on", type: "date", col: true },
        { name: "isActive", label: "Active", type: "boolean" },
      ]}
    />
  );
}
