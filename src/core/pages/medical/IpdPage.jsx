import { useState } from "react";
import { Tabs } from "../../components/common.jsx";
import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const IPD_STATUS = ["admitted", "discharged", "transferred"];

export default function IpdPage() {
  const [tab, setTab] = useState("admissions");

  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "admissions", label: "IPD Admissions" },
          { value: "wards", label: "Wards" },
          { value: "beds", label: "Beds" },
        ]}
      />

      {tab === "admissions" && (
        <ResourceManager
          title="IPD Admissions"
          subtitle="In-patient admissions, ward/bed allocation and discharge"
          itemLabel="admission"
          searchPlaceholder="Search by diagnosis…"
          resource={api.medical.ipdAdmissions}
          filters={[{ name: "status", label: "All statuses", options: IPD_STATUS }]}
          defaults={{ status: "admitted", admittedAt: new Date().toISOString().slice(0, 16) }}
          fields={[
            { name: "patientId", label: "Patient", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.patients.list({ limit: 200 }) },
            { name: "doctorId", label: "Doctor", type: "ref", col: true, optionLabel: "name", load: () => api.medical.doctors.list({ limit: 200 }) },
            { name: "wardId", label: "Ward", type: "ref", col: true, optionLabel: "name", load: () => api.medical.wards.list({ limit: 100 }) },
            { name: "bedId", label: "Bed", type: "ref", col: true, optionLabel: "code", load: () => api.medical.beds.list({ limit: 200 }) },
            { name: "admittedAt", label: "Admitted at", type: "datetime", col: true },
            { name: "dischargedAt", label: "Discharged at", type: "datetime" },
            { name: "status", label: "Status", type: "select", options: IPD_STATUS, col: true },
            { name: "diagnosis", label: "Diagnosis", type: "textarea", span: "full" },
            { name: "notes", label: "Notes", type: "textarea", span: "full" },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}

      {tab === "wards" && (
        <ResourceManager
          title="Wards"
          subtitle="Ward / cabin inventory"
          itemLabel="ward"
          searchPlaceholder="Search wards…"
          resource={api.medical.wards}
          filters={[{ name: "type", label: "All types", options: ["general", "cabin", "icu", "emergency", "maternity"] }]}
          defaults={{ isActive: true }}
          fields={[
            { name: "code", label: "Code", col: true },
            { name: "name", label: "Name", required: true, col: true },
            { name: "type", label: "Type", type: "select", options: ["general", "cabin", "icu", "emergency", "maternity"], col: true },
            { name: "floor", label: "Floor", col: true },
            { name: "capacity", label: "Capacity", type: "number" },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}

      {tab === "beds" && (
        <ResourceManager
          title="Beds"
          subtitle="Beds and their occupancy status"
          itemLabel="bed"
          searchPlaceholder="Search beds…"
          resource={api.medical.beds}
          filters={[{ name: "status", label: "All statuses", options: ["available", "occupied", "maintenance"] }]}
          defaults={{ status: "available", isActive: true }}
          fields={[
            { name: "code", label: "Bed code", required: true, col: true },
            { name: "wardId", label: "Ward", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.wards.list({ limit: 100 }) },
            { name: "type", label: "Type", col: true },
            { name: "dailyCharge", label: "Daily charge", type: "money", col: true },
            { name: "status", label: "Status", type: "select", options: ["available", "occupied", "maintenance"], col: true },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}
    </div>
  );
}
