import { useState } from "react";
import { Tabs } from "../../components/common.jsx";
import ResourceManager from "../../components/ResourceManager.jsx";
import CertificateTemplatesManager from "../../components/CertificateTemplatesManager.jsx";
import { api } from "../../api/crud.js";

// Dynamic course catalogue + categories + certificate templates. Courses and
// categories are config-driven (every field maps 1:1 to the backend `writable`
// list). Certificate templates use the visual builder with a live preview, which
// stores its settings in the template's `design` object.

const LEVELS = ["beginner", "intermediate", "advanced"];

export default function CoursesPage() {
  const [tab, setTab] = useState("courses");

  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "courses", label: "Courses" },
          { value: "categories", label: "Categories" },
          { value: "templates", label: "Certificate Templates" },
        ]}
      />

      {tab === "courses" && (
        <div>
          <h2 className="text-lg font-semibold mb-1">Courses</h2>
          <ResourceManager
            subtitle="Vocational courses offered through the training programme"
            itemLabel="course"
            canCreate
            canEdit
            canDelete
            searchPlaceholder="Search courses…"
            resource={api.training.courses}
            filters={[{ name: "level", label: "All levels", options: LEVELS }]}
            defaults={{ level: "beginner", mode: "onsite", isActive: true }}
            fields={[
              { name: "code", label: "Code", required: true, col: true, placeholder: "TRN-101" },
              { name: "title", label: "Title", required: true, col: true },
              { name: "categoryId", label: "Category", type: "ref", col: true, optionLabel: "name", load: () => api.training.courseCategories.list({ limit: 100 }) },
              { name: "level", label: "Level", type: "select", options: LEVELS, col: true },
              { name: "mode", label: "Mode", type: "select", options: ["onsite", "online", "hybrid"] },
              { name: "durationMonths", label: "Duration (months)", type: "number", min: 0 },
              { name: "totalHours", label: "Total hours", type: "number", min: 0 },
              { name: "order", label: "Display order", type: "number" },
              { name: "certTemplateId", label: "Certificate template", type: "ref", optionLabel: "name", load: () => api.training.certificateTemplates.list({ limit: 100 }) },
              { name: "description", label: "Description", type: "textarea", span: "full" },
              { name: "feeOptions", label: "Course fees", type: "fees", span: "full", hint: "Simple amounts — no JSON. Stored as the course's fee options." },
              { name: "modules", label: "Course Modules / Syllabus", type: "modules", span: "full", hint: "Add each module with its title and hours — no JSON syntax needed." },
              { name: "isActive", label: "Active", type: "boolean", col: true, tableLabel: "Status" },
            ]}
          />
        </div>
      )}

      {tab === "categories" && (
        <div>
          <h2 className="text-lg font-semibold mb-1">Course categories</h2>
          <ResourceManager
            subtitle="Group courses into categories"
            itemLabel="category"
            canCreate
            canEdit
            canDelete
            searchPlaceholder="Search categories…"
            resource={api.training.courseCategories}
            defaults={{ isActive: true }}
            fields={[
              { name: "name", label: "Name", required: true, col: true },
              { name: "order", label: "Display order", type: "number" },
              { name: "description", label: "Description", type: "textarea", span: "full" },
              { name: "isActive", label: "Active", type: "boolean", col: true, tableLabel: "Status" },
            ]}
          />
        </div>
      )}

      {tab === "templates" && (
        <div>
          <h2 className="text-lg font-semibold mb-1">Certificate templates</h2>
          <CertificateTemplatesManager
            resource={api.training.certificateTemplates}
            subtitle="Visual landscape certificate designs used when issuing training certificates"
          />
        </div>
      )}
    </div>
  );
}
