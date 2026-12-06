import { useState } from "react";
import { Tabs } from "../../components/common.jsx";
import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";

const FORMS = ["tablet", "capsule", "syrup", "injection", "ointment", "drops", "inhaler", "other"];
const PO_STATUS = ["draft", "ordered", "received", "cancelled"];
const MOVEMENT_TYPES = ["in", "out", "adjust"];
const DISPENSE_STATUS = ["dispensed", "partial", "cancelled"];

// Pharmacy: catalogue, suppliers, stock, purchasing and dispensing — every
// panel is a plain ResourceManager so the whole module is configuration only.
export default function PharmacyPage() {
  const [tab, setTab] = useState("medicines");

  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "medicines", label: "Medicines" },
          { value: "categories", label: "Categories" },
          { value: "suppliers", label: "Suppliers" },
          { value: "stock", label: "Stock Batches" },
          { value: "moves", label: "Stock Movements" },
          { value: "purchases", label: "Purchase Orders" },
          { value: "receipts", label: "Goods Receipts" },
          { value: "dispenses", label: "Dispensing" },
        ]}
      />

      {tab === "medicines" && (
        <ResourceManager
          title="Medicines"
          subtitle="Medicine catalogue shared across branches"
          itemLabel="medicine"
          createLabel="New medicine"
          searchPlaceholder="Search by name or generic…"
          resource={api.medical.medicines}
          defaults={{ isActive: true }}
          fields={[
            { name: "name", label: "Brand name", required: true, col: true },
            { name: "genericName", label: "Generic name", col: true },
            { name: "categoryId", label: "Category", type: "ref", col: true, optionLabel: "name", load: () => api.medical.medicineCategories.list({ limit: 200 }) },
            { name: "form", label: "Form", type: "select", options: FORMS, col: true },
            { name: "strength", label: "Strength" },
            { name: "unit", label: "Unit", col: true },
            { name: "reorderLevel", label: "Reorder level", type: "number" },
            { name: "order", label: "Display order", type: "number" },
            { name: "isActive", label: "Active", type: "boolean", col: true, tableLabel: "Status" },
          ]}
        />
      )}

      {tab === "categories" && (
        <ResourceManager
          title="Medicine Categories"
          subtitle="Group medicines into therapeutic categories"
          itemLabel="category"
          searchPlaceholder="Search categories…"
          resource={api.medical.medicineCategories}
          defaults={{ isActive: true }}
          fields={[
            { name: "name", label: "Name", required: true, col: true },
            { name: "order", label: "Display order", type: "number" },
            { name: "description", label: "Description", type: "textarea", span: "full" },
            { name: "isActive", label: "Active", type: "boolean", col: true, tableLabel: "Status" },
          ]}
        />
      )}

      {tab === "suppliers" && (
        <ResourceManager
          title="Suppliers"
          subtitle="Medicine and consumable suppliers"
          itemLabel="supplier"
          searchPlaceholder="Search suppliers…"
          resource={api.medical.suppliers}
          defaults={{ isActive: true }}
          fields={[
            { name: "name", label: "Name", required: true, col: true },
            { name: "contactPerson", label: "Contact person", col: true },
            { name: "phone", label: "Phone", type: "phone", col: true },
            { name: "email", label: "Email" },
            { name: "terms", label: "Payment terms" },
            { name: "isActive", label: "Active", type: "boolean", col: true, tableLabel: "Status" },
            { name: "address", label: "Address", type: "textarea", span: "full" },
          ]}
        />
      )}

      {tab === "stock" && (
        <ResourceManager
          title="Stock Batches"
          subtitle="Physical medicine stock, by batch and expiry"
          itemLabel="stock batch"
          createLabel="New stock batch"
          searchPlaceholder="Search by batch no…"
          resource={api.medical.stockBatches}
          defaults={{ isActive: true }}
          fields={[
            { name: "medicineId", label: "Medicine", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.medicines.list({ limit: 200 }) },
            { name: "batchNo", label: "Batch no", col: true },
            { name: "expiry", label: "Expiry", type: "date", col: true },
            { name: "qtyOnHand", label: "Qty on hand", type: "number", col: true },
            { name: "costPrice", label: "Cost price", type: "money", col: true, min: 0 },
            { name: "salePrice", label: "Sale price", type: "money", col: true, min: 0 },
            { name: "supplierId", label: "Supplier", type: "ref", optionLabel: "name", load: () => api.medical.suppliers.list({ limit: 200 }) },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}

      {tab === "moves" && (
        <ResourceManager
          title="Stock Movements"
          subtitle="In / out / adjustment audit trail for every batch"
          itemLabel="stock movement"
          searchPlaceholder="Search by reference…"
          resource={api.medical.stockMovements}
          filters={[{ name: "type", label: "All types", options: MOVEMENT_TYPES }]}
          defaults={{ type: "out", isActive: true }}
          fields={[
            { name: "medicineId", label: "Medicine", type: "ref", col: true, optionLabel: "name", load: () => api.medical.medicines.list({ limit: 200 }) },
            { name: "batchId", label: "Stock batch", type: "ref", col: true, optionLabel: "batchNo", load: () => api.medical.stockBatches.list({ limit: 200 }) },
            { name: "type", label: "Type", type: "select", options: MOVEMENT_TYPES, col: true },
            { name: "qty", label: "Qty", type: "number", col: true },
            { name: "ref", label: "Reference" },
            { name: "note", label: "Note", span: "full" },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}

      {tab === "purchases" && (
        <ResourceManager
          title="Purchase Orders"
          subtitle="Orders raised against suppliers"
          itemLabel="purchase order"
          createLabel="New purchase order"
          searchPlaceholder="Search by PO no…"
          resource={api.medical.purchaseOrders}
          filters={[{ name: "status", label: "All statuses", options: PO_STATUS }]}
          defaults={{ status: "draft", orderedAt: new Date().toISOString().slice(0, 10), isActive: true }}
          fields={[
            { name: "poNo", label: "PO no", col: true, placeholder: "Auto if blank" },
            { name: "supplierId", label: "Supplier", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.suppliers.list({ limit: 200 }) },
            { name: "total", label: "Total", type: "money", col: true, min: 0 },
            { name: "status", label: "Status", type: "select", options: PO_STATUS, col: true },
            { name: "orderedAt", label: "Ordered on", type: "date", col: true },
            { name: "items", label: "Items (JSON array)", type: "json", span: "full", placeholder: '[ { "medicineId": "…", "name": "Napa", "qty": 100, "unitPrice": 1.5 } ]' },
            { name: "notes", label: "Notes", type: "textarea", span: "full" },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}

      {tab === "receipts" && (
        <ResourceManager
          title="Goods Receipts"
          subtitle="Stock received against purchase orders"
          itemLabel="goods receipt"
          createLabel="New goods receipt"
          searchPlaceholder="Search by GRN no…"
          resource={api.medical.goodsReceipts}
          defaults={{ receivedAt: new Date().toISOString().slice(0, 10), isActive: true }}
          fields={[
            { name: "grnNo", label: "GRN no", col: true, placeholder: "Auto if blank" },
            { name: "poId", label: "Purchase order", type: "ref", col: true, optionLabel: "poNo", load: () => api.medical.purchaseOrders.list({ limit: 200 }) },
            { name: "supplierId", label: "Supplier", type: "ref", col: true, optionLabel: "name", load: () => api.medical.suppliers.list({ limit: 200 }) },
            { name: "total", label: "Total", type: "money", col: true, min: 0 },
            { name: "receivedAt", label: "Received on", type: "date", col: true },
            { name: "items", label: "Items (JSON array)", type: "json", span: "full", placeholder: '[ { "medicineId": "…", "batchNo": "B1", "qty": 100, "costPrice": 1.5 } ]' },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}

      {tab === "dispenses" && (
        <ResourceManager
          title="Dispensing"
          subtitle="Medicines dispensed against prescriptions"
          itemLabel="dispense"
          createLabel="New dispense"
          searchPlaceholder="Search by dispense no…"
          resource={api.medical.dispenses}
          filters={[{ name: "status", label: "All statuses", options: DISPENSE_STATUS }]}
          defaults={{ status: "dispensed", dispensedAt: new Date().toISOString().slice(0, 16), isActive: true }}
          fields={[
            { name: "dispenseNo", label: "Dispense no", col: true, placeholder: "Auto if blank" },
            { name: "patientId", label: "Patient", type: "ref", required: true, col: true, optionLabel: "name", load: () => api.medical.patients.list({ limit: 200 }) },
            { name: "prescriptionId", label: "Prescription", type: "ref", optionLabel: "advice", load: () => api.medical.prescriptions.list({ limit: 200 }) },
            { name: "total", label: "Total", type: "money", col: true, min: 0 },
            { name: "status", label: "Status", type: "select", options: DISPENSE_STATUS, col: true },
            { name: "dispensedAt", label: "Dispensed at", type: "datetime", col: true },
            { name: "items", label: "Items (JSON array)", type: "json", span: "full", placeholder: '[ { "medicineId": "…", "name": "Napa", "qty": 10, "salePrice": 2 } ]' },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}
    </div>
  );
}
