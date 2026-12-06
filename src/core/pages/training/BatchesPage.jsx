import { useState } from "react";
import { Tabs } from "../../components/common.jsx";
import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const BATCH_STATUS = ["planned", "running", "completed", "cancelled"];

export default function BatchesPage() {
  const [tab, setTab] = useState("batches");

  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "batches", label: "Batches" },
          { value: "sessions", label: "Class Schedule" },
        ]}
      />

      {tab === "batches" && (
        <div>
          <h2 className="text-lg font-semibold mb-1">Batches</h2>
          <ResourceManager
            subtitle="Cohorts of trainees running through a course"
            itemLabel="batch"
            searchPlaceholder="Search batches…"
            resource={api.training.batches}
            filters={[{ name: "status", label: "All statuses", options: BATCH_STATUS }]}
            defaults={{ status: "planned", isActive: true }}
            fields={[
              { name: "code", label: "Batch code", required: true, col: true, placeholder: "B-2026-01" },
              { name: "courseId", label: "Course", type: "ref", col: true, optionLabel: "title", load: () => api.training.courses.list({ limit: 100 }) },
              { name: "trainerId", label: "Trainer", type: "ref", col: true, optionLabel: "name", load: () => api.training.trainers.list({ limit: 100 }) },
              { name: "startDate", label: "Start date", type: "date", col: true },
              { name: "endDate", label: "End date", type: "date" },
              { name: "capacity", label: "Capacity", type: "number", min: 0 },
              { name: "status", label: "Status", type: "select", options: BATCH_STATUS, col: true },
              { name: "schedule", label: "Weekly class schedule", type: "schedule", span: "full", hint: "Tick the class days and set the daily start & end time — no JSON." },
              { name: "isActive", label: "Active", type: "boolean" },
            ]}
          />
        </div>
      )}

      {tab === "sessions" && (
        <div>
          <h2 className="text-lg font-semibold mb-1">Class schedule</h2>
          <ResourceManager
            subtitle="Individual class sessions within a batch"
            itemLabel="session"
            searchPlaceholder="Search sessions…"
            resource={api.training.batchSessions}
            defaults={{ isActive: true }}
            fields={[
              { name: "batchId", label: "Batch", type: "ref", col: true, optionLabel: "code", required: true, load: () => api.training.batches.list({ limit: 100 }) },
              { name: "date", label: "Date", type: "date", col: true, required: true },
              { name: "topic", label: "Topic", col: true },
              { name: "startTime", label: "Start time", type: "time" },
              { name: "endTime", label: "End time", type: "time" },
              { name: "isActive", label: "Active", type: "boolean" },
            ]}
          />
        </div>
      )}
    </div>
  );
}
