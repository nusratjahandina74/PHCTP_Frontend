import { useState } from "react";
import { Tabs } from "../../components/common.jsx";
import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function DoctorsPage() {
  const [tab, setTab] = useState("doctors");

  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "doctors", label: "Doctors" },
          { value: "schedules", label: "Schedules" },
        ]}
      />

      {tab === "doctors" && (
        <ResourceManager
          title="Doctors"
          subtitle="Consultant directory and their details"
          itemLabel="doctor"
          searchPlaceholder="Search by name or specialization…"
          resource={api.medical.doctors}
          filters={[{ name: "status", label: "All statuses", options: ["active", "inactive"] }]}
          defaults={{ status: "active", isActive: true }}
          fields={[
            { name: "name", label: "Name", required: true, col: true },
            { name: "specialization", label: "Specialization", col: true },
            { name: "regNo", label: "Registration no" },
            { name: "qualification", label: "Qualification", col: true },
            { name: "consultationFee", label: "Consultation fee", type: "money", col: true },
            { name: "phone", label: "Phone" },
            { name: "email", label: "Email" },
            { name: "status", label: "Status", type: "select", options: ["active", "inactive"], col: true },
            { name: "photo", label: "Photo", type: "image", col: true },
            { name: "isActive", label: "Enabled", type: "boolean" },
            { name: "schedule", label: "Schedule (JSON)", type: "json", span: "full", placeholder: '[ { "day": "Sun", "start": "10:00", "end": "13:00" } ]' },
          ]}
        />
      )}

      {tab === "schedules" && (
        <ResourceManager
          title="Doctor schedules"
          subtitle="Weekly availability and slot limits"
          itemLabel="schedule"
          searchPlaceholder="Search schedules…"
          resource={api.medical.doctorSchedules}
          defaults={{ day: "Sun", isActive: true }}
          fields={[
            { name: "doctorId", label: "Doctor", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.doctors.list({ limit: 200 }) },
            { name: "day", label: "Day", type: "select", options: DAYS, col: true },
            { name: "maxPatients", label: "Max patients", type: "number", col: true },
            { name: "isActive", label: "Active", type: "boolean" },
            { name: "slots", label: "Slots (JSON array)", type: "json", span: "full", placeholder: '[ "10:00", "10:30", "11:00" ]' },
          ]}
        />
      )}
    </div>
  );
}
