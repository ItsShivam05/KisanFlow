"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import { AppShell } from "@/components/app-shell";

type ProcurementRequest = {
  id: string;
  buyer_name?: string;
  product_name: string;
  requested_quantity_kg: number;
  base_price_per_kg: number | null;
  route_cost_inr: number | null;
  gov_profit_inr: number | null;
  final_offer_price_per_kg: number | null;
  final_total_price_inr: number | null;
  nearest_warehouse: string | null;
  rejection_reason?: string;
  quality_requirement: string;
  required_by: string;
  destination_name: string;
  destination_region: string;
  status: string;
  created_at: string;
};

type AllocationProposal = {
  rank: number;
  product_cost_inr: number;
  logistics_cost_inr: number;
  total_landed_cost_inr: number;
  savings_vs_cheapest_single_supplier_inr: number;
  explanation: string;
  suppliers: {
    supplier_id: string;
    name: string;
    allocated_quantity_kg: number;
    price_per_kg: number;
    product_cost_inr: number;
  }[];
};

type AllocationData = {
  best_proposal: AllocationProposal;
  proposals: AllocationProposal[];
};

function getStatusBadge(status: string) {
  switch (status) {
    case "ACCEPTED":
    case "CONFIRMED":
      return "bg-emerald-950/60 text-emerald-300 border-emerald-500/30";
    case "REJECTED":
      return "bg-rose-950/60 text-rose-300 border-rose-500/30";
    case "OFFER_READY":
      return "bg-indigo-950/60 text-indigo-300 border-indigo-500/30";
    case "MATCHED":
      return "bg-cyan-950/60 text-cyan-300 border-cyan-500/30";
    case "PENDING":
    default:
      return "bg-amber-950/60 text-amber-300 border-amber-500/30";
  }
}

export default function ProcurementHubPage() {
  const router = useRouter();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [requests, setRequests] = useState<ProcurementRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // AI Match modal
  const [selectedReq, setSelectedReq] = useState<ProcurementRequest | null>(null);
  const [allocation, setAllocation] = useState<AllocationData | null>(null);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [actioningId, setActioningId] = useState<string | null>(null);

  async function loadRequests() {
    try {
      const data = await apiRequest<ProcurementRequest[]>("/procurement-requests");
      setRequests(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load procurement requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!localStorage.getItem("kisanflow_token")) {
      router.replace("/login");
      return;
    }
    void apiRequest<{ user: { role: string } }>("/auth/me")
      .then((data) => setUserRole(data.user.role?.toUpperCase()))
      .catch(() => {});
    void loadRequests();
  }, [router]);

  async function handleAccept(reqId: string) {
    setActioningId(reqId);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/procurement-requests/${reqId}/accept`, { method: "POST" });
      setMessage("Offer accepted! Order placed and visible under Orders & Delivery.");
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to accept offer.");
    } finally {
      setActioningId(null);
    }
  }

  async function handleReject(reqId: string) {
    setActioningId(reqId);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/procurement-requests/${reqId}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason: "Buyer declined offer" }),
      });
      setMessage("Offer rejected. Status updated.");
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reject offer.");
    } finally {
      setActioningId(null);
    }
  }

  async function viewAiMatch(req: ProcurementRequest) {
    setSelectedReq(req);
    setLoadingMatch(true);
    setError("");
    try {
      const alloc = await apiRequest<AllocationData>(`/procurement-requests/${req.id}/optimize-allocation`, {
        method: "POST",
      });
      setAllocation(alloc);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compute AI supplier allocation.");
    } finally {
      setLoadingMatch(false);
    }
  }

  const isAdmin = userRole === "ADMIN";

  return (
    <AppShell backHref="/dashboard" backLabel="Dashboard">
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="eyebrow">{isAdmin ? "Central Hub Operations" : "Buyer Sourcing & Demands"}</p>
          <h1 className="page-title text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {isAdmin ? "Buyer Procurement Demands & Pricing Breakdown" : "Your Procurement Requirements"}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            {isAdmin
              ? "Monitor all commercial buyer procurement demands, calculated route costs, 1% government margins, and final offers across the network."
              : "Track your vegetable requirements, transparent pricing breakdowns, and accept or reject calculated offers."}
          </p>
        </div>

        {!isAdmin && (
          <Link
            href="/procurement/new"
            className="btn-primary inline-flex items-center gap-2 self-start sm:self-auto text-xs px-4 py-2.5 font-semibold shadow-lg shadow-indigo-500/20"
          >
            <span>+</span> New Requirement
          </Link>
        )}
      </div>

      {message && (
        <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-xs font-semibold text-emerald-300">
          ✓ {message}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs font-semibold text-rose-300">
          ✕ {error}
        </div>
      )}

      {/* Requests Table */}
      <div className="mt-6 overflow-hidden rounded-xl border border-slate-800 bg-[#101728] shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#0c1222] text-slate-400">
              <tr>
                {isAdmin && <th className="px-4 py-3 font-semibold">Buyer</th>}
                <th className="px-4 py-3 font-semibold">Vegetable</th>
                <th className="px-3 py-3 font-semibold text-right">Quantity</th>
                <th className="px-3 py-3 font-semibold text-right">Base Price</th>
                <th className="px-3 py-3 font-semibold text-right">Route Cost</th>
                <th className="px-3 py-3 font-semibold text-right">Govt Profit (1%)</th>
                <th className="px-3 py-3 font-semibold text-right">Final Offer</th>
                <th className="px-3 py-3 font-semibold">Destination</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 10 : 9} className="p-8 text-center text-slate-500">
                    Loading procurement demands…
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 10 : 9} className="p-8 text-center text-slate-500">
                    No active procurement requests found.
                  </td>
                </tr>
              ) : (
                requests.map((r) => {
                  const basePrice = r.base_price_per_kg ? `₹${Number(r.base_price_per_kg).toFixed(2)}/kg` : "—";
                  const routeCost = r.route_cost_inr ? `₹${Number(r.route_cost_inr).toLocaleString()}` : "—";
                  const govProfit = r.gov_profit_inr ? `₹${Number(r.gov_profit_inr).toLocaleString()}` : "—";
                  const finalTotal = r.final_total_price_inr ? `₹${Number(r.final_total_price_inr).toLocaleString()}` : "—";
                  const finalPerKg = r.final_offer_price_per_kg ? `₹${Number(r.final_offer_price_per_kg).toFixed(2)}/kg` : "—";
                  return (
                    <tr key={r.id} className="hover:bg-slate-800/40 transition">
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <p className="font-semibold text-white">{r.buyer_name || "Buyer Org"}</p>
                          <p className="text-[10px] text-slate-500 font-mono">{r.id.slice(0, 8)}…</p>
                        </td>
                      )}
                      <td className="px-4 py-3 font-bold text-white">{r.product_name}</td>
                      <td className="px-3 py-3 text-right font-bold text-indigo-400">
                        {Number(r.requested_quantity_kg).toLocaleString()} kg
                      </td>
                      <td className="px-3 py-3 text-right text-slate-300">{basePrice}</td>
                      <td className="px-3 py-3 text-right text-cyan-400">{routeCost}</td>
                      <td className="px-3 py-3 text-right text-emerald-400">{govProfit}</td>
                      <td className="px-3 py-3 text-right">
                        <p className="font-bold text-white">{finalTotal}</p>
                        <p className="text-[10px] text-indigo-300 font-semibold">{finalPerKg}</p>
                      </td>
                      <td className="px-3 py-3 text-slate-400">
                        {r.destination_region || "Patna"}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${getStatusBadge(r.status)}`}>
                          {r.status}
                        </span>
                        {r.rejection_reason && (
                          <p className="text-[10px] text-rose-400 mt-1 truncate max-w-xs">{r.rejection_reason}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status === "OFFER_READY" && !isAdmin ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleReject(r.id)}
                              disabled={actioningId === r.id}
                              className="rounded-lg border border-rose-500/50 bg-rose-950/40 px-2 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-900/40 transition"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAccept(r.id)}
                              disabled={actioningId === r.id}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 transition shadow-xs"
                            >
                              Accept
                            </button>
                          </div>
                        ) : r.status === "ACCEPTED" || r.status === "CONFIRMED" ? (
                          <span className="text-[11px] font-semibold text-emerald-400">✓ Accepted</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => viewAiMatch(r)}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-950/40 px-2 py-1 text-[11px] font-semibold text-indigo-300 hover:bg-indigo-900/50 transition shadow-xs"
                          >
                            ⚡ AI Match
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Match Modal */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl rounded-2xl border border-slate-800 bg-[#101728] p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                  AI Multi-Supplier Allocation
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Procurement Match for {selectedReq.requested_quantity_kg} kg {selectedReq.product_name}
                </h3>
                <p className="text-xs text-slate-400">
                  Destination: {selectedReq.destination_name} ({selectedReq.destination_region})
                </p>
              </div>
              <button
                onClick={() => { setSelectedReq(null); setAllocation(null); }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ✕
              </button>
            </div>

            {loadingMatch ? (
              <div className="p-12 text-center text-xs text-slate-400 animate-pulse">
                Evaluating feasible supplier combinations & calculating landed cost…
              </div>
            ) : allocation && allocation.best_proposal ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 text-xs font-bold text-indigo-300">
                      Rank #1 Feasible Combination
                    </span>
                    {allocation.best_proposal.savings_vs_cheapest_single_supplier_inr > 0 && (
                      <span className="text-xs font-bold text-emerald-300 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-500/30">
                        Estimated Savings: ₹{allocation.best_proposal.savings_vs_cheapest_single_supplier_inr}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-xs text-slate-200 bg-[#0d1322] p-2.5 rounded-lg border border-slate-800 leading-relaxed">
                    💡 <strong className="text-indigo-300">Selection Rationale:</strong> {allocation.best_proposal.explanation}
                  </p>

                  <div className="mt-3 space-y-2">
                    <p className="text-[11px] font-bold uppercase text-slate-400">Allocated Verified Farmers:</p>
                    <div className="grid gap-2">
                      {allocation.best_proposal.suppliers.map((s, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0d1322] p-2.5 text-xs">
                          <div>
                            <p className="font-semibold text-white">{s.name}</p>
                            <p className="text-[10px] text-slate-500 font-mono">ID: {s.supplier_id.slice(0, 10)}…</p>
                          </div>
                          <div className="text-right">
                            <span className="inline-block rounded bg-indigo-950/60 border border-indigo-500/30 px-2 py-0.5 font-bold text-indigo-300">
                              {s.allocated_quantity_kg} kg @ ₹{s.price_per_kg}/kg
                            </span>
                            <p className="text-[10px] text-slate-400 mt-0.5">₹{s.product_cost_inr}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    onClick={() => { setSelectedReq(null); setAllocation(null); }}
                    className="rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <p className="p-8 text-center text-xs text-slate-500">No active supplier combination found for this demand.</p>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
