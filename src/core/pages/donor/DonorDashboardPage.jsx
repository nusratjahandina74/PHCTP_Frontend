import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, Heart, TrendingUp, Users, Coins, ArrowLeft } from "lucide-react";
import { getDonorDonations, getDonorImpact, getDonorProfile, getCoreUser } from "../../api/coreAuth.js";
import { getCoreToken } from "../../api/coreClient.js";
import PanelNoticeBoard from "../../components/PanelNoticeBoard.jsx";

// ---------------------------------------------------------------------------
// Donor Dashboard — total donated, donation history with downloadable money
// receipts, and the Fund Impact Tracker (updates posted by the Super Admin).
// ---------------------------------------------------------------------------
export default function DonorDashboardPage() {
  const [donations, setDonations] = useState([]);
  const [total, setTotal] = useState(0);
  const [count, setCount] = useState(0);
  const [impact, setImpact] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchParams] = useSearchParams();
  const paid = searchParams.get("paid");

  const user = getCoreUser();

  useEffect(() => {
    let cancelled = false;
    Promise.all([getDonorDonations(), getDonorImpact(), getDonorProfile().catch(() => null)])
      .then(([don, imp, prof]) => {
        if (cancelled) return;
        setDonations(don?.items || []);
        setTotal(don?.total || 0);
        setCount(don?.count || 0);
        setImpact(imp?.items || []);
        setProfile(prof?.donor || null);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || "Failed to load donor data.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const downloadReceipt = (id) => {
    const token = getCoreToken();
    const base = import.meta.env.VITE_API_BASE_URL || "";
    const url = `${base}/api/core/donor/donations/${id}/receipt`;
    // Open the receipt in a new tab with the auth header via a blob fetch so
    // the protected endpoint receives the Bearer token.
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.text())
      .then((html) => {
        const blob = new Blob([html], { type: "text/html" });
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, "_blank");
      })
      .catch(() => window.open(url, "_blank"));
  };

  const statusColor = (s) =>
    s === "confirmed" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
    : s === "cancelled" ? "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
    : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-gray-900">
        <div className="animate-spin h-10 w-10 border-4 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900">
      {/* Top bar */}
      <header className="bg-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center gap-3">
          <Link to="/site" className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white text-sm">
            <ArrowLeft className="h-4 w-4" /> Back to site
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-slate-300">Welcome, <b className="text-white">{user?.name || profile?.name || "Donor"}</b></span>
            <Link to="/site/donate" className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 text-slate-900 px-3 h-9 text-sm font-semibold hover:bg-amber-400">
              <Heart className="h-4 w-4" /> Donate Now
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {paid === "success" && (
          <div className="mb-6 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200 px-4 py-3">
            Thank you! Your donation was received successfully. Your receipt is available below.
          </div>
        )}
        {paid === "failed" && (
          <div className="mb-6 rounded-lg border border-red-300 bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-200 px-4 py-3">
            Your payment could not be completed. Please try again or use the manual payment option.
          </div>
        )}
        {error && (
          <div className="mb-6 rounded-lg border border-red-300 bg-red-50 text-red-800 px-4 py-3">{error}</div>
        )}

        {/* KPI cards */}
        <div className="grid gap-4 sm:grid-cols-3 mb-8">
          <div className="rounded-xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                <Coins className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-gray-400 uppercase">Total Donated</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">৳ {total.toLocaleString("en-BD")}</div>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                <Heart className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-gray-400 uppercase">Donations</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{count}</div>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-lg bg-sky-100 dark:bg-sky-900/40 text-sky-600 dark:text-sky-300 flex items-center justify-center">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-gray-400 uppercase">Impact Updates</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{impact.length}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Donation history */}
        <section className="mb-10">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Donation History</h2>
          <div className="rounded-xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-gray-700 text-slate-600 dark:text-gray-300 text-left">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Receipt No.</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Method</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-gray-700">
                  {donations.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-gray-400">
                        No donations yet. <Link to="/site/donate" className="text-emerald-600 hover:underline font-semibold">Make your first donation</Link>
                      </td>
                    </tr>
                  )}
                  {donations.map((d) => (
                    <tr key={d._id} className="text-slate-700 dark:text-gray-200">
                      <td className="px-4 py-3">{new Date(d.createdAt).toLocaleDateString("en-GB")}</td>
                      <td className="px-4 py-3 font-mono text-xs">{d.receiptNo || "-"}</td>
                      <td className="px-4 py-3 capitalize">{d.type || "general"}</td>
                      <td className="px-4 py-3 uppercase text-xs">{d.method || "-"}</td>
                      <td className="px-4 py-3 font-semibold">৳ {Number(d.amount || 0).toLocaleString("en-BD")}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColor(d.status)}`}>
                          {d.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {d.status === "confirmed" ? (
                          <button
                            onClick={() => downloadReceipt(d._id)}
                            className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 text-xs font-semibold"
                          >
                            <Download className="h-3.5 w-3.5" /> Download
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Fund Impact Tracker */}
        <section>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" /> Fund Impact Tracker
          </h2>
          {impact.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-gray-600 bg-white dark:bg-gray-800 p-8 text-center text-slate-500 dark:text-gray-400">
              No fund impact updates yet. Updates from the Super Admin will appear here showing how your donations are being used.
            </div>
          ) : (
            <div className="space-y-4">
              {impact.map((item) => (
                <div key={item._id} className="rounded-xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                    <span className="text-xs text-slate-500 dark:text-gray-400 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString("en-GB")}
                    </span>
                  </div>
                  {item.description && <p className="text-sm text-slate-600 dark:text-gray-300 mb-3">{item.description}</p>}
                  <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-gray-400">
                    {item.project && <span>Project: <b className="text-slate-800 dark:text-gray-200 capitalize">{item.project}</b></span>}
                    {item.cause && <span>Cause: <b className="text-slate-800 dark:text-gray-200">{item.cause}</b></span>}
                    {item.beneficiaries > 0 && <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {item.beneficiaries} beneficiaries</span>}
                    {item.amountUsed > 0 && <span className="flex items-center gap-1"><Coins className="h-3.5 w-3.5" /> ৳ {item.amountUsed.toLocaleString("en-BD")} used</span>}
                    {item.progress > 0 && <span>Progress: {item.progress}%</span>}
                  </div>
                  {item.progress > 0 && (
                    <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-gray-700 overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, item.progress)}%` }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Notice Board — only notices targeted at the Donor panel. */}
        <section className="mt-10">
          <PanelNoticeBoard panel="donor" title="Notice Board" />
        </section>
      </div>
    </div>
  );
}
