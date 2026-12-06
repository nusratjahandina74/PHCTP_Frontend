import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const METHODS = ["cash", "bkash", "nagad", "bank", "card"];

export default function FeesPage() {
  return (
    <ResourceManager
      title="Fee Collection"
      subtitle="Record trainee fee payments and receipts"
      itemLabel="fee payment"
      searchPlaceholder="Search by receipt no or transaction ref…"
      resource={api.training.feePayments}
      filters={[{ name: "method", label: "All methods", options: METHODS }]}
      defaults={{ method: "cash", paidAt: new Date().toISOString().slice(0, 10), isActive: true }}
      fields={[
        { name: "receiptNo", label: "Receipt no", col: true, placeholder: "Auto if blank" },
        { name: "traineeId", label: "Trainee", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.training.trainees.list({ limit: 100 }) },
        { name: "batchId", label: "Batch", type: "ref", col: true, optionLabel: "code", load: () => api.training.batches.list({ limit: 100 }) },
        { name: "amount", label: "Amount", type: "money", required: true, col: true, min: 0 },
        { name: "method", label: "Method", type: "select", options: METHODS, col: true },
        { name: "trxRef", label: "Transaction ref" },
        { name: "paidAt", label: "Paid on", type: "date", col: true },
        { name: "enrollmentId", label: "Enrollment", type: "ref", optionLabel: "status", load: () => api.training.enrollments.list({ limit: 100 }) },
        { name: "note", label: "Note", type: "textarea", span: "full" },
        { name: "isActive", label: "Active", type: "boolean" },
      ]}
    />
  );
}
