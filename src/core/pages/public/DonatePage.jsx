import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Heart, CheckCircle2, Wallet, ShieldCheck, LogIn, UserPlus, Copy, Check } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Loading, FormField, Select, Textarea, useToast } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { isCoreLoggedIn, getCoreUser } from "../../api/coreClient.js";
import { isDonor, createDonorDonation, initiateAamarPay } from "../../api/coreAuth.js";

// ---------------------------------------------------------------------------
// Clean, centered Donation page. Donors must be logged in. Supports aamarPay
// (online) + manual bKash/Nagad/Bank TrxID. The left "Our active causes"
// column has been removed; cause selection is a dropdown inside the form.
// ---------------------------------------------------------------------------

const TYPES = [
  { value: "general", label: "General donation" },
  { value: "zakat", label: "Zakat" },
  { value: "sadaqah", label: "Sadaqah" },
  { value: "sadaqah-jariyah", label: "Sadaqah Jariyah" },
  { value: "iftar", label: "Iftar / Food" },
  { value: "medical", label: "Medical fund" },
  { value: "education", label: "Education fund" },
  { value: "training", label: "Training Fund" },
];

const MANUAL_METHODS = [
  { value: "bkash", label: "bKash" },
  { value: "nagad", label: "Nagad" },
  { value: "bank", label: "Bank transfer" },
];

// Builds the full, copy-ready bank block from the CMS fields (structured fields
// first, then any free-text notes the Super Admin added).
function buildBankText(ps = {}) {
  const lines = [
    ps.bankName && `Bank Name: ${ps.bankName}`,
    ps.accountName && `Account Name: ${ps.accountName}`,
    ps.accountNumber && `Account Number: ${ps.accountNumber}`,
    ps.branchName && `Branch: ${ps.branchName}`,
    ps.routingNumber && `Routing Number: ${ps.routingNumber}`,
    ps.swiftCode && `SWIFT / BIC: ${ps.swiftCode}`,
    ps.bankDetails && String(ps.bankDetails).trim(),
  ].filter(Boolean);
  return lines.join("\n");
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through to the legacy path */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function CopyButton({ text, label = "Copy" }) {
  const [copied, setCopied] = useState(false);
  const onClick = async () => {
    const ok = await copyText(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return (
    <Button type="button" size="sm" variant="outline" onClick={onClick} className="shrink-0">
      {copied ? <Check className="h-4 w-4 mr-1.5 text-emerald-600" /> : <Copy className="h-4 w-4 mr-1.5" />}
      {copied ? "Copied!" : label}
    </Button>
  );
}

export default function DonatePage() {
  const { money, org } = useOrgConfig();
  const toast = useToast();
  const [causes, setCauses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const loggedIn = isCoreLoggedIn();
  const donor = getCoreUser();
  const donorIsUser = isDonor(donor);

  const [searchParams] = useSearchParams();
  // Fresh payment accounts straight from the CMS (falls back to the cached org config).
  const [livePayment, setLivePayment] = useState(null);
  const paymentSettings = { ...(org?.paymentSettings || {}), ...(livePayment || {}) };
  const aamarpayEnabled = paymentSettings.aamarpayEnabled !== false;
  const manualEnabled = paymentSettings.manualPaymentEnabled !== false;

  const presetType = searchParams.get("type");
  const [form, setForm] = useState({
    amount: "",
    type: TYPES.some((t) => t.value === presetType) ? presetType : "general",
    causeId: searchParams.get("cause") || "",
    note: "",
    method: aamarpayEnabled ? "aamarpay" : (manualEnabled ? "bkash" : "aamarpay"),
    trxRef: "",
  });

  useEffect(() => {
    pub.get("/causes")
      .then(({ data }) => setCauses(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Always show the latest bKash / Nagad / Bank accounts saved by the Super Admin.
  useEffect(() => {
    let alive = true;
    pub.get("/organization")
      .then(({ data }) => { if (alive && data?.organization?.paymentSettings) setLivePayment(data.organization.paymentSettings); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (loading) return <Loading label="Loading donation options…" />;

  // Not logged in → prompt to register/login as a Donor.
  if (!loggedIn || !donorIsUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="h-16 w-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-5">
          <Heart className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Donate &amp; Support</h1>
        <p className="text-muted-foreground mt-2 max-w-lg mx-auto">
          To donate, please register or log in as a <b>Donor</b>. Your donor account lets you track every donation,
          download digital money receipts, and see exactly how your funds are being used.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/core-login?mode=register">
            <Button className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white">
              <UserPlus className="h-4 w-4 mr-2" /> Register as Donor
            </Button>
          </Link>
          <Link to="/core-login">
            <Button variant="outline" className="w-full sm:w-auto">
              <LogIn className="h-4 w-4 mr-2" /> Login
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Please enter a valid amount.");
      return;
    }
    const isManual = form.method !== "aamarpay";
    if (isManual && !form.trxRef.trim()) {
      toast.error("Please enter your transaction ID (TrxID).");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        amount,
        type: form.type,
        method: isManual ? form.method : "aamarpay",
        trxRef: form.trxRef || "",
        causeId: form.causeId || null,
        note: form.note || "",
        gateway: isManual ? "manual" : "aamarpay",
      };
      const data = await createDonorDonation(payload);
      const donation = data?.donation || {};

      if (!isManual) {
        // Initiate aamarPay and redirect the browser to the payment URL.
        const pay = await initiateAamarPay(donation.id);
        if (pay?.paymentUrl) {
          window.location.href = pay.paymentUrl;
          return;
        }
        toast.error(pay?.message || "Could not initiate online payment.");
        setReceipt(donation);
        return;
      }

      setReceipt(donation);
      toast.success(data?.message || "Thank you for your donation.");
      setForm((f) => ({ ...f, amount: "", trxRef: "", note: "" }));
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not record the donation. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (receipt) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Thank you for your donation</h1>
        <p className="text-muted-foreground mt-2">
          {form.method === "aamarpay"
            ? "Your online payment is being processed."
            : "Your donation has been recorded and is pending confirmation by our team."}
        </p>
        {receipt.receiptNo && (
          <Card className="mt-6 p-5 text-left">
            <div className="text-sm text-muted-foreground">Receipt number</div>
            <div className="text-lg font-semibold text-slate-900 dark:text-white">{receipt.receiptNo}</div>
            <div className="text-xs text-muted-foreground mt-2">
              Status: <b className="capitalize">{receipt.status}</b>. You can view this and download your money receipt from your <Link to="/donor/dashboard" className="text-emerald-600 hover:underline">Donor Dashboard</Link>.
            </div>
          </Card>
        )}
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button onClick={() => setReceipt(null)}>Make another donation</Button>
          <Link to="/donor/dashboard">
            <Button variant="outline">Go to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  const isManual = form.method !== "aamarpay";
  const bankText = buildBankText(paymentSettings);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="text-center mb-10">
        <div className="h-14 w-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <Heart className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Donate &amp; Support</h1>
        <p className="text-muted-foreground mt-2 max-w-xl mx-auto">
          Welcome back, <b>{donor?.name}</b>. Your Zakat, Sadaqah and general donations fund real families — education, skills and healthcare.
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-semibold flex items-center gap-2 text-slate-900 dark:text-white">
          <Wallet className="h-5 w-5 text-rose-600" /> Make a donation
        </h2>
        <form onSubmit={submit} className="space-y-5 mt-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Donation type">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
            </FormField>
            <FormField label="Amount" required>
              <Input type="number" min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0" />
            </FormField>
          </div>

          {causes.length > 0 && (
            <FormField label="Cause (optional)">
              <Select value={form.causeId} onChange={(e) => setForm({ ...form, causeId: e.target.value })}>
                <option value="">General fund</option>
                {causes.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
              </Select>
            </FormField>
          )}

          <FormField label="Payment method">
            <Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
              {aamarpayEnabled && <option value="aamarpay">Online (aamarPay — bKash / Nagad / Cards)</option>}
              {manualEnabled && MANUAL_METHODS.map((m) => <option key={m.value} value={m.value}>Manual — {m.label} (TrxID)</option>)}
            </Select>
          </FormField>

          {isManual && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 p-4 text-sm space-y-3">
              <p className="text-amber-900 dark:text-amber-200 font-medium">
                {form.method === "bank"
                  ? "Transfer the amount to the bank account below, then enter the transaction / reference ID."
                  : `Send the amount to our ${form.method === "bkash" ? "bKash" : "Nagad"} number below, then enter the transaction ID (TrxID).`}
              </p>

              {form.method === "bkash" && (
                paymentSettings.bkashNumber ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-white/70 dark:bg-black/20 border border-amber-200 dark:border-amber-800 px-3 py-2.5">
                    <div>
                      <div className="text-xs text-amber-800 dark:text-amber-300">bKash number</div>
                      <div className="text-lg font-bold tracking-wide text-slate-900 dark:text-white select-all">{paymentSettings.bkashNumber}</div>
                    </div>
                    <CopyButton text={paymentSettings.bkashNumber} label="Copy number" />
                  </div>
                ) : (
                  <p className="text-amber-800 dark:text-amber-300">The bKash number has not been published yet. Please choose another method or contact us.</p>
                )
              )}

              {form.method === "nagad" && (
                paymentSettings.nagadNumber ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-white/70 dark:bg-black/20 border border-amber-200 dark:border-amber-800 px-3 py-2.5">
                    <div>
                      <div className="text-xs text-amber-800 dark:text-amber-300">Nagad number</div>
                      <div className="text-lg font-bold tracking-wide text-slate-900 dark:text-white select-all">{paymentSettings.nagadNumber}</div>
                    </div>
                    <CopyButton text={paymentSettings.nagadNumber} label="Copy number" />
                  </div>
                ) : (
                  <p className="text-amber-800 dark:text-amber-300">The Nagad number has not been published yet. Please choose another method or contact us.</p>
                )
              )}

              {form.method === "bank" && (
                bankText ? (
                  <div className="rounded-md bg-white/70 dark:bg-black/20 border border-amber-200 dark:border-amber-800 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">Bank account details</div>
                      <CopyButton text={bankText} label="Copy details" />
                    </div>
                    <pre className="whitespace-pre-wrap break-words font-sans text-sm text-slate-900 dark:text-white select-all">{bankText}</pre>
                  </div>
                ) : (
                  <p className="text-amber-800 dark:text-amber-300">Bank account details have not been published yet. Please choose another method or contact us.</p>
                )
              )}

              <FormField label={form.method === "bank" ? "Transaction / Reference ID" : "Transaction ID (TrxID)"} required>
                <Input value={form.trxRef} onChange={(e) => setForm({ ...form, trxRef: e.target.value })} placeholder="Enter TrxID" />
              </FormField>
            </div>
          )}

          <FormField label="Note (optional)">
            <Textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Any message with your donation…" />
          </FormField>

          <Button type="submit" disabled={saving} className="w-full bg-rose-600 hover:bg-rose-700 text-white">
            {saving ? "Submitting…" : isManual ? "Submit donation" : "Pay with aamarPay"}
          </Button>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground justify-center">
            <ShieldCheck className="h-3.5 w-3.5" />
            {isManual
              ? "Your donation will be confirmed by our team after verification."
              : "You will be redirected to aamarPay's secure checkout."}
          </p>
        </form>
      </Card>
    </div>
  );
}
