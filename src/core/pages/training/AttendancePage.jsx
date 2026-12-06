import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const STATUS = ["present", "absent", "late", "leave"];

export default function AttendancePage() {
  return (
    <ResourceManager
      title="Attendance"
      subtitle="Daily attendance per trainee and session"
      itemLabel="attendance record"
      searchPlaceholder="Search attendance…"
      resource={api.training.attendance}
      filters={[{ name: "status", label: "All statuses", options: STATUS }]}
      defaults={{ status: "present", isActive: true }}
      fields={[
        { name: "date", label: "Date", type: "date", required: true, col: true },
        { name: "batchId", label: "Batch", type: "ref", col: true, optionLabel: "code", load: () => api.training.batches.list({ limit: 100 }) },
        { name: "sessionId", label: "Session", type: "ref", optionLabel: "topic", load: () => api.training.batchSessions.list({ limit: 100 }) },
        { name: "traineeId", label: "Trainee", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.training.trainees.list({ limit: 100 }) },
        { name: "status", label: "Status", type: "select", options: STATUS, col: true },
        { name: "remark", label: "Remark", span: "full" },
        { name: "isActive", label: "Active", type: "boolean" },
      ]}
    />
  );
}
