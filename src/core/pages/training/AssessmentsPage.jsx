import { useState } from "react";
import { Tabs } from "../../components/common.jsx";
import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const TYPES = ["quiz", "exam", "practical", "assignment"];

export default function AssessmentsPage() {
  const [tab, setTab] = useState("assessments");

  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "assessments", label: "Assessments" },
          { value: "results", label: "Results" },
        ]}
      />

      {tab === "assessments" && (
        <div>
          <h2 className="text-lg font-semibold mb-1">Assessments</h2>
          <ResourceManager
            subtitle="Quizzes, exams and practical evaluations per batch"
            itemLabel="assessment"
            searchPlaceholder="Search assessments…"
            resource={api.training.assessments}
            filters={[{ name: "type", label: "All types", options: TYPES }]}
            defaults={{ type: "exam", isActive: true }}
            fields={[
              { name: "title", label: "Title", required: true, col: true },
              { name: "batchId", label: "Batch", type: "ref", col: true, optionLabel: "code", load: () => api.training.batches.list({ limit: 100 }) },
              { name: "type", label: "Type", type: "select", options: TYPES, col: true },
              { name: "fullMarks", label: "Full marks", type: "number", col: true },
              { name: "weight", label: "Weight (%)", type: "number" },
              { name: "isActive", label: "Active", type: "boolean" },
            ]}
          />
        </div>
      )}

      {tab === "results" && (
        <div>
          <h2 className="text-lg font-semibold mb-1">Assessment results</h2>
          <ResourceManager
            subtitle="Marks awarded to each trainee"
            itemLabel="result"
            searchPlaceholder="Search results…"
            resource={api.training.assessmentResults}
            defaults={{ isActive: true }}
            fields={[
              { name: "assessmentId", label: "Assessment", type: "ref", required: true, col: true, optionLabel: "title", load: () => api.training.assessments.list({ limit: 100 }) },
              { name: "traineeId", label: "Trainee", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.training.trainees.list({ limit: 100 }) },
              { name: "marks", label: "Marks", type: "number", col: true },
              { name: "grade", label: "Grade", col: true },
              { name: "remark", label: "Remark", span: "full" },
              { name: "isActive", label: "Active", type: "boolean" },
            ]}
          />
        </div>
      )}
    </div>
  );
}
