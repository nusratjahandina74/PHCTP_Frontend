import { useState } from "react";
import { Tabs } from "../../components/common.jsx";
import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const ORDER_STATUS = ["ordered", "sample-collected", "reported", "cancelled"];
const RESULT_STATUS = ["pending", "reported", "verified"];

export default function LabPage() {
  const [tab, setTab] = useState("orders");

  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "orders", label: "Lab Orders" },
          { value: "results", label: "Results" },
          { value: "catalogue", label: "Test Catalogue" },
        ]}
      />

      {tab === "orders" && (
        <ResourceManager
          title="Lab Orders"
          subtitle="Laboratory test orders raised for patients"
          itemLabel="lab order"
          createLabel="New lab order"
          searchPlaceholder="Search by order no…"
          resource={api.medical.labOrders}
          filters={[{ name: "status", label: "All statuses", options: ORDER_STATUS }]}
          defaults={{ status: "ordered", orderedAt: new Date().toISOString().slice(0, 16), isActive: true }}
          fields={[
            { name: "orderNo", label: "Order no", col: true, placeholder: "Auto if blank" },
            { name: "patientId", label: "Patient", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.patients.list({ limit: 200 }) },
            { name: "visitId", label: "OPD visit", type: "ref", optionLabel: "diagnosis", load: () => api.medical.opdVisits.list({ limit: 200 }) },
            { name: "admissionId", label: "IPD admission", type: "ref", optionLabel: "diagnosis", load: () => api.medical.ipdAdmissions.list({ limit: 200 }) },
            { name: "status", label: "Status", type: "select", options: ORDER_STATUS, col: true },
            { name: "orderedAt", label: "Ordered at", type: "datetime", col: true },
            { name: "testIds", label: "Tests (JSON array of ids)", type: "json", span: "full", placeholder: '[ "LAB_TEST_ID_1", "LAB_TEST_ID_2" ]' },
            { name: "notes", label: "Notes", type: "textarea", span: "full" },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}

      {tab === "results" && (
        <ResourceManager
          title="Lab Results"
          subtitle="Results recorded against each ordered test"
          itemLabel="lab result"
          searchPlaceholder="Search results…"
          resource={api.medical.labResults}
          filters={[{ name: "status", label: "All statuses", options: RESULT_STATUS }]}
          defaults={{ status: "pending", reportedAt: new Date().toISOString().slice(0, 16), isActive: true }}
          fields={[
            { name: "orderId", label: "Lab order", type: "ref", required: true, col: true, optionLabel: "orderNo", load: () => api.medical.labOrders.list({ limit: 200 }) },
            { name: "patientId", label: "Patient", type: "ref", col: true, optionLabel: "name", load: () => api.medical.patients.list({ limit: 200 }) },
            { name: "testId", label: "Test", type: "ref", col: true, optionLabel: "name", load: () => api.medical.labTests.list({ limit: 200 }) },
            { name: "resultValue", label: "Result value", col: true },
            { name: "unit", label: "Unit" },
            { name: "normalRange", label: "Normal range" },
            { name: "status", label: "Status", type: "select", options: RESULT_STATUS, col: true },
            { name: "reportedAt", label: "Reported at", type: "datetime" },
            { name: "reportFile", label: "Report file URL" },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}

      {tab === "catalogue" && (
        <ResourceManager
          title="Lab Test Catalogue"
          subtitle="Available laboratory tests and their prices"
          itemLabel="lab test"
          createLabel="New lab test"
          searchPlaceholder="Search by code or name…"
          resource={api.medical.labTests}
          defaults={{ isActive: true }}
          fields={[
            { name: "code", label: "Code", required: true, col: true },
            { name: "name", label: "Name", required: true, col: true },
            { name: "category", label: "Category", col: true },
            { name: "sampleType", label: "Sample type" },
            { name: "price", label: "Price", type: "money", col: true, min: 0 },
            { name: "turnaroundHours", label: "Turnaround (hours)", type: "number" },
            { name: "unit", label: "Unit" },
            { name: "normalRange", label: "Normal range" },
            { name: "order", label: "Display order", type: "number" },
            { name: "isActive", label: "Active", type: "boolean", col: true, tableLabel: "Status" },
          ]}
        />
      )}
    </div>
  );
}
