import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Wallet } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import {
  Tabs, PageHeader, SectionCard, DataTable, Pagination, FormField, Modal,
  StatusBadge, Select, Textarea, useToast,
} from "../../components/common.jsx";
import ResourceManager from "../../components/ResourceManager.jsx";
import { api } from "../../api/crud.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

const PAY_METHODS = ["cash", "card", "bkash", "nagad", "bank"];
const DISCOUNT_STATUS = ["pending", "approved", "rejected"];

// Medical billing. Bills are created through a purpose-built modal (multi-line
// items + an optional welfare discount) because the server recomputes every
// total; everything else — schemes, discount rows and daily collections — is a
// plain ResourceManager.
export default function BillingPage() {
  const [tab, setTab] = useState("bills");

  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "bills", label: "Bills" },
          { value: "payments", label: "Payments" },
          { value: "schemes", label: "Welfare Schemes" },
          { value: "discounts", label: "Discounts" },
          { value: "collections", label: "Daily Collections" },
        ]}
      />

      {tab === "bills" && <BillsTab />}
      {tab === "payments" && <PaymentsTab />}

      {tab === "schemes" && (
        <ResourceManager
          title="Welfare Schemes"
          subtitle="Discount rules applied to eligible patients' bills"
          itemLabel="scheme"
          createLabel="New scheme"
          searchPlaceholder="Search by code or name…"
          resource={api.medical.welfareSchemes}
          defaults={{ appliesTo: "bill", isActive: true }}
          fields={[
            { name: "code", label: "Code", required: true, col: true },
            { name: "name", label: "Name", required: true, col: true },
            { name: "percent", label: "Percent (%)", type: "number", col: true, min: 0, max: 100 },
            { name: "flatAmount", label: "Flat amount", type: "money", col: true, min: 0 },
            { name: "appliesTo", label: "Applies to", type: "select", options: ["bill", "medicine", "lab", "bed"], col: true },
            { name: "requiresApproval", label: "Requires approval", type: "boolean" },
            { name: "order", label: "Display order", type: "number" },
            { name: "isActive", label: "Active", type: "boolean", col: true, tableLabel: "Status" },
            { name: "description", label: "Description", type: "textarea", span: "full" },
          ]}
        />
      )}

      {tab === "discounts" && (
        <ResourceManager
          title="Welfare Discounts"
          subtitle="Discount rows applied to patient bills"
          itemLabel="discount"
          searchPlaceholder="Search by reason…"
          resource={api.medical.discounts}
          filters={[{ name: "status", label: "All statuses", options: DISCOUNT_STATUS }]}
          defaults={{ status: "pending" }}
          fields={[
            { name: "patientId", label: "Patient", type: "ref", col: true, optionLabel: "name", load: () => api.medical.patients.list({ limit: 200 }) },
            { name: "billId", label: "Bill", type: "ref", optionLabel: "billNo", load: () => api.medical.bills.list({ limit: 200 }) },
            { name: "schemeId", label: "Scheme", type: "ref", optionLabel: "name", load: () => api.medical.welfareSchemes.list({ limit: 200 }) },
            { name: "percent", label: "Percent (%)", type: "number", col: true, min: 0 },
            { name: "amount", label: "Amount", type: "money", col: true, min: 0 },
            { name: "status", label: "Status", type: "select", options: DISCOUNT_STATUS, col: true },
            { name: "reason", label: "Reason", span: "full" },
          ]}
        />
      )}

      {tab === "collections" && (
        <ResourceManager
          title="Daily Collections"
          subtitle="Materialised daily cash / card / mobile collection totals"
          itemLabel="collection"
          searchPlaceholder="Search collections…"
          resource={api.medical.dailyCollections}
          defaults={{ date: new Date().toISOString().slice(0, 10), isActive: true }}
          fields={[
            { name: "date", label: "Date", type: "date", required: true, col: true },
            { name: "cashTotal", label: "Cash", type: "money", col: true, min: 0 },
            { name: "cardTotal", label: "Card", type: "money", col: true, min: 0 },
            { name: "mobileTotal", label: "Mobile", type: "money", col: true, min: 0 },
            { name: "otherTotal", label: "Other", type: "money", col: true, min: 0 },
            { name: "totalAmount", label: "Total", type: "money", col: true, min: 0 },
            { name: "billCount", label: "Bill count", type: "number" },
            { name: "notes", label: "Notes", span: "full" },
            { name: "isActive", label: "Active", type: "boolean" },
          ]}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bills: list + a create modal with line items and an optional welfare scheme.
// ---------------------------------------------------------------------------
function BillsTab() {
  const toast = useToast();
  const { money } = useOrgConfig();
  const [rows, setRows] = useState([]);
  const [patients, setPatients] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ patientId: "", schemeId: "", discountAmount: "", discountReason: "", note: "" });
  const [items, setItems] = useState([{ label: "", qty: 1, unitPrice: "" }]);

  useEffect(() => {
    api.medical.patients.list({ limit: 200 }).then((r) => setPatients(r.items || [])).catch(() => {});
    api.medical.welfareSchemes.list({ limit: 200 }).then((r) => setSchemes(r.items || [])).catch(() => {});
  }, []);

  const load = () => {
    setLoading(true);
    api.medical.bills.list({ page })
      .then((res) => {
        setRows(res.items || []);
        setMeta({ page: res.page || 1, pages: res.pages || 1, total: res.total || 0 });
      })
      .catch(() => toast.error("Could not load bills."))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [page, tick]);

  const nameOf = (id) => patients.find((p) => p._id === id)?.name || (id ? "—" : "—");

  const itemsTotal = useMemo(
    () => items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.unitPrice) || 0), 0),
    [items],
  );

  const resetForm = () => {
    setForm({ patientId: "", schemeId: "", discountAmount: "", discountReason: "", note: "" });
    setItems([{ label: "", qty: 1, unitPrice: "" }]);
  };

  const setItem = (i, patch) => setItems((list) => list.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  const create = async (e) => {
    e.preventDefault();
    if (!form.patientId) { toast.error("Select a patient."); return; }
    const cleanItems = items
      .filter((it) => it.label && (Number(it.qty) || 0) > 0)
      .map((it) => ({ label: it.label, refType: "other", qty: Number(it.qty) || 1, unitPrice: Number(it.unitPrice) || 0 }));
    if (!cleanItems.length) { toast.error("Add at least one line item."); return; }
    setSaving(true);
    try {
      await api.medical.bills.create({
        patientId: form.patientId,
        items: cleanItems,
        schemeId: form.schemeId || undefined,
        discountAmount: form.schemeId ? undefined : (Number(form.discountAmount) || undefined),
        discountReason: form.discountReason || undefined,
        note: form.note || undefined,
      });
      toast.success("Bill created.");
      setOpen(false);
      resetForm();
      setTick((t) => t + 1);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create the bill.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: "billNo", header: "Bill no", render: (r) => <span className="font-mono text-xs">{r.billNo}</span> },
    { key: "patient", header: "Patient", render: (r) => nameOf(r.patientId) },
    { key: "subtotal", header: "Subtotal", render: (r) => money(r.subtotal) },
    { key: "discountTotal", header: "Discount", render: (r) => money(r.discountTotal) },
    { key: "netTotal", header: "Net", render: (r) => <span className="font-semibold">{money(r.netTotal)}</span> },
    { key: "dueTotal", header: "Due", render: (r) => money(r.dueTotal) },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Bills"
        subtitle="Patient bills with server-computed totals and welfare discounts"
        actions={<Button onClick={() => { resetForm(); setOpen(true); }}><Plus className="h-4 w-4" /> New bill</Button>}
      />
      <SectionCard bodyClassName="p-0">
        <div className="p-4">
          <DataTable columns={columns} rows={rows} loading={loading} />
          <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPage={setPage} />
        </div>
      </SectionCard>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New bill"
        size="xl"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={create} disabled={saving}>{saving ? "Saving…" : "Create bill"}</Button>
          </>
        }
      >
        <form onSubmit={create} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Patient" required>
              <Select value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
                <option value="">— Select patient —</option>
                {patients.map((p) => <option key={p._id} value={p._id}>{p.name} {p.patientNo ? `(${p.patientNo})` : ""}</option>)}
              </Select>
            </FormField>
            <FormField label="Welfare scheme" hint="Applies a configured discount automatically">
              <Select value={form.schemeId} onChange={(e) => setForm({ ...form, schemeId: e.target.value })}>
                <option value="">— None —</option>
                {schemes.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}{s.percent ? ` (${s.percent}%)` : s.flatAmount ? ` (${money(s.flatAmount)})` : ""}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Line items</label>
              <Button type="button" variant="outline" size="sm" onClick={() => setItems((l) => [...l, { label: "", qty: 1, unitPrice: "" }])}>
                <Plus className="h-4 w-4" /> Add item
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((it, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input className="flex-1" placeholder="Description (e.g. Consultation)" value={it.label} onChange={(e) => setItem(i, { label: e.target.value })} />
                  <Input className="w-20" type="number" min="1" placeholder="Qty" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} />
                  <Input className="w-28" type="number" min="0" step="any" placeholder="Unit price" value={it.unitPrice} onChange={(e) => setItem(i, { unitPrice: e.target.value })} />
                  <Button type="button" variant="ghost" size="icon" disabled={items.length === 1} onClick={() => setItems((l) => l.filter((_, idx) => idx !== i))}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="text-right text-sm mt-2 text-muted-foreground">
              Subtotal: <span className="font-semibold text-foreground">{money(itemsTotal)}</span>
            </div>
          </div>

          {!form.schemeId && (
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Manual discount amount" hint="Leave blank for none">
                <Input type="number" min="0" step="any" value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: e.target.value })} />
              </FormField>
              <FormField label="Discount reason">
                <Input value={form.discountReason} onChange={(e) => setForm({ ...form, discountReason: e.target.value })} placeholder="e.g. Welfare case" />
              </FormField>
            </div>
          )}

          <FormField label="Note">
            <Textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Payments: list + a "receive payment" modal against a bill. The backend
// recomputes the bill's paid/due/status from the payment sum.
// ---------------------------------------------------------------------------
function PaymentsTab() {
  const toast = useToast();
  const { money } = useOrgConfig();
  const [rows, setRows] = useState([]);
  const [bills, setBills] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ billId: "", amount: "", method: "cash", trxRef: "", note: "" });

  useEffect(() => {
    api.medical.bills.list({ limit: 200 }).then((r) => setBills(r.items || [])).catch(() => {});
  }, [tick]);

  const load = () => {
    setLoading(true);
    api.medical.payments.list({ page })
      .then((res) => {
        setRows(res.items || []);
        setMeta({ page: res.page || 1, pages: res.pages || 1, total: res.total || 0 });
      })
      .catch(() => toast.error("Could not load payments."))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [page, tick]);

  const billNo = (id) => bills.find((b) => b._id === id)?.billNo || "—";

  const receive = async (e) => {
    e.preventDefault();
    if (!form.billId) { toast.error("Select a bill."); return; }
    if (!(Number(form.amount) > 0)) { toast.error("Enter a positive amount."); return; }
    setSaving(true);
    try {
      await api.medical.payments.create({
        billId: form.billId,
        amount: Number(form.amount),
        method: form.method,
        trxRef: form.trxRef || undefined,
        note: form.note || undefined,
      });
      toast.success("Payment received.");
      setOpen(false);
      setForm({ billId: "", amount: "", method: "cash", trxRef: "", note: "" });
      setTick((t) => t + 1);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not record the payment.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: "receiptNo", header: "Receipt no", render: (r) => <span className="font-mono text-xs">{r.receiptNo}</span> },
    { key: "bill", header: "Bill", render: (r) => billNo(r.billId) },
    { key: "amount", header: "Amount", render: (r) => <span className="font-semibold">{money(r.amount)}</span> },
    { key: "method", header: "Method", render: (r) => <span className="capitalize">{r.method}</span> },
    { key: "trxRef", header: "Trx ref", render: (r) => r.trxRef || "—" },
    { key: "paidAt", header: "Paid at", render: (r) => (r.paidAt ? new Date(r.paidAt).toLocaleString("en-GB") : "—") },
  ];

  return (
    <div>
      <PageHeader
        title="Payments"
        subtitle="Payments received against patient bills"
        actions={<Button onClick={() => setOpen(true)}><Wallet className="h-4 w-4" /> Receive payment</Button>}
      />
      <SectionCard bodyClassName="p-0">
        <div className="p-4">
          <DataTable columns={columns} rows={rows} loading={loading} />
          <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPage={setPage} />
        </div>
      </SectionCard>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Receive payment"
        size="md"
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={receive} disabled={saving}>{saving ? "Saving…" : "Receive"}</Button>
          </>
        }
      >
        <form onSubmit={receive} className="space-y-4">
          <FormField label="Bill" required>
            <Select value={form.billId} onChange={(e) => setForm({ ...form, billId: e.target.value })}>
              <option value="">— Select bill —</option>
              {bills.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.billNo} — due {money(b.dueTotal)}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Amount" required>
              <Input type="number" min="0" step="any" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </FormField>
            <FormField label="Method">
              <Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                {PAY_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </FormField>
          </div>
          <FormField label="Transaction ref" hint="For mobile / bank payments">
            <Input value={form.trxRef} onChange={(e) => setForm({ ...form, trxRef: e.target.value })} />
          </FormField>
          <FormField label="Note">
            <Textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
