"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { AppShell } from "@/components/app-shell";

type HistoryData = {
  role: string;
  farmer_supplies: {
    id: string;
    product_name: string;
    total_quantity_kg: number;
    asking_price_per_kg: number;
    ai_reference_price?: number;
    price_difference?: number;
    review_status: string;
    rejection_reason?: string;
    notes?: string;
    region?: string;
    supplier_name?: string;
    created_at: string;
  }[];
  buyer_requests: {
    id: string;
    product_name: string;
    requested_quantity_kg: number;
    base_price_per_kg: number | null;
    route_cost_inr: number | null;
    gov_profit_inr: number | null;
    final_offer_price_per_kg: number | null;
    final_total_price_inr: number | null;
    status: string;
    rejection_reason?: string;
    destination_name: string;
    buyer_name?: string;
    created_at: string;
  }[];
  orders: {
    id: string;
    product_name: string;
    quantity_kg: number;
    total_amount: number;
    final_price_per_kg?: number;
    status: string;
    delivery_status?: string;
    created_at: string;
  }[];
};

function getBadge(status: string) {
  switch (status) {
    case "APPROVED":
    case "ACCEPTED":
    case "DELIVERED":
    case "CONFIRMED":
      return "bg-emerald-950/60 text-emerald-300 border-emerald-500/30";
    case "REJECTED":
      return "bg-rose-950/60 text-rose-300 border-rose-500/30";
    case "OUT_FOR_DELIVERY":
      return "bg-blue-950/60 text-blue-300 border-blue-500/30";
    case "OFFER_READY":
      return "bg-indigo-950/60 text-indigo-300 border-indigo-500/30";
    case "PENDING":
    default:
      return "bg-amber-950/60 text-amber-300 border-amber-500/30";
  }
}

export default function HistoryPage() {
  const router = useRouter();
  const [data, setData] = useState<HistoryData | null>(null);
  const [activeTab, setActiveTab] = useState<"supplies" | "requests" | "orders">("supplies");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("kisanflow_token")) {
      router.replace("/login");
      return;
    }
    apiRequest<HistoryData>("/history")
      .then((res) => {
        setData(res);
        if (res.role === "BUYER" || res.role === "CONSUMER") {
          setActiveTab("requests");
        } else {
          setActiveTab("supplies");
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load audit history.");
      })
      .finally(() => setLoading(false));
  }, [router]);

  const role = data?.role || "";
  const isAdmin = role === "ADMIN";
  const isFarmer = role === "FARMER" || role === "FPO";
  const isBuyer = role === "BUYER" || role === "CONSUMER";

  return (
    <AppShell backHref="/dashboard" backLabel="Dashboard">
      <div className="mt-6">
        <p className="eyebrow">Database Audit Trail</p>
        <h1 className="page-title text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Lifecycle & Transaction History
        </h1>
        <p className="mt-2 text-slate-400 text-sm">
          Complete, persistent database audit log of all supply submissions, pricing reviews, buyer demands, approvals, rejections, and completed orders.
        </p>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-xs font-semibold text-rose-300">
          ✕ {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-8 flex border-b border-slate-800 gap-2">
        {(isFarmer || isAdmin) && (
          <button
            onClick={() => setActiveTab("supplies")}
            className={`pb-3 px-4 text-xs font-bold border-b-2 transition ${
              activeTab === "supplies"
                ? "border-indigo-500 text-indigo-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Farmer Supplies ({data?.farmer_supplies.length || 0})
          </button>
        )}

        {(isBuyer || isAdmin) && (
          <button
            onClick={() => setActiveTab("requests")}
            className={`pb-3 px-4 text-xs font-bold border-b-2 transition ${
              activeTab === "requests"
                ? "border-indigo-500 text-indigo-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Buyer Demands ({data?.buyer_requests.length || 0})
          </button>
        )}

        <button
          onClick={() => setActiveTab("orders")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition ${
            activeTab === "orders"
              ? "border-indigo-500 text-indigo-300"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Orders ({data?.orders.length || 0})
        </button>
      </div>

      {/* Content */}
      <div className="mt-6">
        {loading ? (
          <div className="card p-12 text-center text-xs text-slate-400 bg-[#101728] border-slate-800 animate-pulse">
            Loading database audit history…
          </div>
        ) : activeTab === "supplies" ? (
          /* Farmer Supplies Table */
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#101728] shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0c1222] text-slate-400">
                  <tr>
                    {isAdmin && <th className="px-4 py-3 font-semibold">Farmer</th>}
                    <th className="px-4 py-3 font-semibold">Vegetable</th>
                    <th className="px-3 py-3 font-semibold text-right">Quantity</th>
                    <th className="px-3 py-3 font-semibold text-right">Farmer Asking</th>
                    <th className="px-3 py-3 font-semibold text-right">AI Ref. Price</th>
                    <th className="px-3 py-3 font-semibold text-right">Difference</th>
                    <th className="px-3 py-3 font-semibold">Status & Feedback</th>
                    <th className="px-4 py-3 font-semibold text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {(!data?.farmer_supplies || data.farmer_supplies.length === 0) ? (
                    <tr>
                      <td colSpan={isAdmin ? 8 : 7} className="p-8 text-center text-slate-500">
                        No supply history records found.
                      </td>
                    </tr>
                  ) : (
                    data.farmer_supplies.map((s) => {
                      const diff = Number(s.price_difference || 0);
                      return (
                        <tr key={s.id} className="hover:bg-slate-800/40 transition">
                          {isAdmin && (
                            <td className="px-4 py-3">
                              <p className="font-semibold text-white">{s.supplier_name || "Farmer"}</p>
                              <p className="text-[10px] text-slate-500 font-mono">{s.region || "Patna"}</p>
                            </td>
                          )}
                          <td className="px-4 py-3 font-bold text-white">{s.product_name}</td>
                          <td className="px-3 py-3 text-right font-bold text-indigo-400">
                            {Number(s.total_quantity_kg).toLocaleString()} kg
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-slate-100">
                            ₹{Number(s.asking_price_per_kg).toFixed(2)}/kg
                          </td>
                          <td className="px-3 py-3 text-right text-cyan-300 font-medium">
                            ₹{Number(s.ai_reference_price || s.asking_price_per_kg).toFixed(2)}/kg
                          </td>
                          <td className="px-3 py-3 text-right font-semibold">
                            <span className={diff > 0 ? "text-amber-400" : diff < 0 ? "text-emerald-400" : "text-slate-400"}>
                              {diff > 0 ? `+₹${diff}` : diff < 0 ? `-₹${Math.abs(diff)}` : "₹0.0"}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${getBadge(s.review_status)}`}>
                              {s.review_status}
                            </span>
                            {s.rejection_reason && (
                              <p className="text-[10px] text-rose-400 mt-1 max-w-xs leading-tight">
                                <strong>Reason:</strong> {s.rejection_reason}
                              </p>
                            )}
                            {s.notes && (
                              <p className="text-[10px] text-slate-400 mt-0.5 max-w-xs truncate italic">
                                "{s.notes}"
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-400">
                            {new Date(s.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === "requests" ? (
          /* Buyer Requests Table */
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#101728] shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0c1222] text-slate-400">
                  <tr>
                    {isAdmin && <th className="px-4 py-3 font-semibold">Buyer</th>}
                    <th className="px-4 py-3 font-semibold">Vegetable</th>
                    <th className="px-3 py-3 font-semibold text-right">Demand</th>
                    <th className="px-3 py-3 font-semibold text-right">Base Price</th>
                    <th className="px-3 py-3 font-semibold text-right">Route Cost</th>
                    <th className="px-3 py-3 font-semibold text-right">Govt Profit (1%)</th>
                    <th className="px-3 py-3 font-semibold text-right">Final Total</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {(!data?.buyer_requests || data.buyer_requests.length === 0) ? (
                    <tr>
                      <td colSpan={isAdmin ? 9 : 8} className="p-8 text-center text-slate-500">
                        No buyer procurement history found.
                      </td>
                    </tr>
                  ) : (
                    data.buyer_requests.map((r) => (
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
                        <td className="px-3 py-3 text-right text-slate-300">
                          {r.base_price_per_kg ? `₹${Number(r.base_price_per_kg).toFixed(2)}/kg` : "—"}
                        </td>
                        <td className="px-3 py-3 text-right text-cyan-400">
                          {r.route_cost_inr ? `₹${Number(r.route_cost_inr).toLocaleString()}` : "—"}
                        </td>
                        <td className="px-3 py-3 text-right text-emerald-400">
                          {r.gov_profit_inr ? `₹${Number(r.gov_profit_inr).toLocaleString()}` : "—"}
                        </td>
                        <td className="px-3 py-3 text-right font-bold text-white">
                          {r.final_total_price_inr ? `₹${Number(r.final_total_price_inr).toLocaleString()}` : "—"}
                        </td>
                        <td className="px-3 py-3">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${getBadge(r.status)}`}>
                            {r.status}
                          </span>
                          {r.rejection_reason && (
                            <p className="text-[10px] text-rose-400 mt-0.5 max-w-xs truncate">{r.rejection_reason}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-400">
                          {new Date(r.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Orders Table */
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#101728] shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0c1222] text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Order ID</th>
                    <th className="px-4 py-3 font-semibold">Vegetable</th>
                    <th className="px-3 py-3 font-semibold text-right">Quantity</th>
                    <th className="px-3 py-3 font-semibold text-right">Total Value</th>
                    <th className="px-3 py-3 font-semibold">Delivery Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Order Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {(!data?.orders || data.orders.length === 0) ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500">
                        No orders recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.orders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-800/40 transition">
                        <td className="px-4 py-3 font-mono text-slate-400 text-[11px]">
                          #{o.id.slice(0, 8)}
                        </td>
                        <td className="px-4 py-3 font-bold text-white">{o.product_name}</td>
                        <td className="px-3 py-3 text-right font-bold text-indigo-400">
                          {Number(o.quantity_kg).toLocaleString()} kg
                        </td>
                        <td className="px-3 py-3 text-right font-bold text-white">
                          ₹{Number(o.total_amount).toLocaleString()}
                        </td>
                        <td className="px-3 py-3">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${getBadge(o.status)}`}>
                            {o.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-400">
                          {new Date(o.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
