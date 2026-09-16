"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { AppShell } from "@/components/app-shell";

type Order = {
  id: string;
  procurement_request_id?: string;
  buyer_user_id?: string;
  buyer_name?: string;
  product_name: string;
  quantity_kg: number;
  base_price_per_kg: number | null;
  route_cost_inr: number | null;
  gov_profit_inr: number | null;
  final_price_per_kg: number | null;
  status: string;
  total_amount: number;
  payment_status: string;
  delivery_status?: string;
  expected_delivery?: string;
  actual_delivery?: string;
  created_at: string;
};

const STATUS_PIPELINE = ["ACCEPTED", "OUT_FOR_DELIVERY", "DELIVERED"] as const;

function getStatusBadge(status: string) {
  switch (status) {
    case "DELIVERED":
      return "bg-emerald-950/60 text-emerald-300 border-emerald-500/30";
    case "OUT_FOR_DELIVERY":
      return "bg-blue-950/60 text-blue-300 border-blue-500/30";
    case "ACCEPTED":
    case "CONFIRMED":
    case "PROCESSING":
      return "bg-amber-950/60 text-amber-300 border-amber-500/30";
    default:
      return "bg-slate-800 text-slate-300 border-slate-700";
  }
}

export default function OrdersPage() {
  const router = useRouter();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState<string | null>(null);

  async function load() {
    try {
      const data = await apiRequest<Order[]>("/orders");
      setOrders(data || []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load orders.");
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
    void load();
  }, [router]);

  async function handleMarkOutForDelivery(orderId: string) {
    setActioningId(orderId);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/orders/${orderId}/out-for-delivery`, { method: "PATCH" });
      setMessage(`Order #${orderId.slice(0, 8)} marked OUT FOR DELIVERY.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to mark out for delivery.");
    } finally {
      setActioningId(null);
    }
  }

  async function handleGotDelivery(orderId: string) {
    setActioningId(orderId);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/orders/${orderId}/confirm-delivered`, { method: "PATCH" });
      setMessage(`Order #${orderId.slice(0, 8)} successfully marked as DELIVERED.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to confirm delivery.");
    } finally {
      setActioningId(null);
    }
  }

  const isAdmin = userRole === "ADMIN";
  const isBuyer = userRole === "BUYER" || userRole === "CONSUMER";

  return (
    <AppShell backHref="/dashboard" backLabel="Dashboard">
      <div className="mt-6">
        <p className="eyebrow">{isAdmin ? "Central Hub Logistics" : "Orders & Deliveries"}</p>
        <h1 className="page-title text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {isAdmin ? "Network Orders & Dispatch Management" : "Your Active Orders"}
        </h1>
        <p className="mt-2 text-slate-400 text-sm">
          {isAdmin
            ? "Manage accepted buyer orders, inspect price breakdowns, and dispatch shipments out for delivery."
            : "Track your confirmed purchases, transparent pricing components, transport status, and confirm delivery receipt."}
        </p>
      </div>

      {message && (
        <div className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-xs font-semibold text-emerald-300">
          ✓ {message}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-xs font-semibold text-rose-300">
          ✕ {error}
        </div>
      )}

      <div className="mt-8 space-y-5">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card p-6 space-y-4 bg-[#101728] border-slate-800">
              <div className="skeleton h-4 w-32" />
              <div className="skeleton h-6 w-24" />
              <div className="skeleton h-3 w-full" />
            </div>
          ))
        ) : orders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-[#101728] p-12 text-center">
            <p className="font-bold text-white text-base">No active orders yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Orders from accepted procurement requirements or approved supplies will appear here.
            </p>
          </div>
        ) : (
          orders.map((order) => {
            const currentStatus = (order.status || "ACCEPTED").toUpperCase();
            const isDelivered = currentStatus === "DELIVERED";
            const isOutForDelivery = currentStatus === "OUT_FOR_DELIVERY";

            return (
              <article key={order.id} className="card p-6 bg-[#101728] border-slate-800 space-y-5 shadow-lg">
                {/* Header Row */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">Order ID</span>
                      <span className="font-mono text-xs text-slate-400">#{order.id.slice(0, 8)}</span>
                    </div>
                    <h2 className="text-xl font-bold text-white mt-1">
                      {order.product_name} — {Number(order.quantity_kg).toLocaleString()} kg
                    </h2>
                    {isAdmin && (
                      <p className="text-xs text-slate-400 mt-0.5">Buyer: <strong>{order.buyer_name || "Buyer Org"}</strong></p>
                    )}
                  </div>

                  <div className="text-right">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold border ${getStatusBadge(currentStatus)}`}>
                      {currentStatus.replace(/_/g, " ")}
                    </span>
                    <p className="text-xl font-bold text-white tabular-nums mt-1">
                      ₹{Number(order.total_amount).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                {/* 4-Part Transparent Price Breakdown */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-3">
                    <p className="text-[10px] uppercase font-semibold text-slate-400">Base ML Price</p>
                    <p className="text-sm font-bold text-slate-200 mt-1">
                      {order.base_price_per_kg ? `₹${Number(order.base_price_per_kg).toFixed(2)}/kg` : "—"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-3">
                    <p className="text-[10px] uppercase font-semibold text-cyan-400">Route & Logistics</p>
                    <p className="text-sm font-bold text-cyan-300 mt-1">
                      {order.route_cost_inr ? `₹${Number(order.route_cost_inr).toLocaleString()}` : "Included"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-3">
                    <p className="text-[10px] uppercase font-semibold text-emerald-400">Govt Profit (1%)</p>
                    <p className="text-sm font-bold text-emerald-300 mt-1">
                      {order.gov_profit_inr ? `₹${Number(order.gov_profit_inr).toLocaleString()}` : "Included"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-3">
                    <p className="text-[10px] uppercase font-semibold text-indigo-300">Final Landed Price</p>
                    <p className="text-sm font-bold text-indigo-200 mt-1">
                      {order.final_price_per_kg ? `₹${Number(order.final_price_per_kg).toFixed(2)}/kg` : `₹${(order.total_amount / (order.quantity_kg || 1)).toFixed(2)}/kg`}
                    </p>
                  </div>
                </div>

                {/* Status Timeline */}
                <div className="rounded-xl bg-[#0c1222] p-4 border border-slate-800">
                  <div className="flex items-center justify-between">
                    {STATUS_PIPELINE.map((step, idx) => {
                      const currentIdx = STATUS_PIPELINE.indexOf(currentStatus as any);
                      const isPast = idx < currentIdx;
                      const isNow = idx === currentIdx || (idx === 0 && currentStatus === "PROCESSING");
                      return (
                        <div key={step} className="flex-1 flex items-center">
                          <div className="flex flex-col items-center flex-1">
                            <div
                              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold ${
                                isPast || (isDelivered && idx <= 2)
                                  ? "border-emerald-500 bg-emerald-600 text-white"
                                  : isNow
                                  ? "border-indigo-400 bg-[#0d1322] text-indigo-400 ring-4 ring-indigo-500/20"
                                  : "border-slate-800 bg-[#0d1322] text-slate-600"
                              }`}
                            >
                              {isPast || (isDelivered && idx <= 2) ? "✓" : idx + 1}
                            </div>
                            <p className={`text-[10px] mt-1.5 font-semibold text-center ${isNow ? "text-indigo-300" : isPast ? "text-slate-300" : "text-slate-600"}`}>
                              {step.replace(/_/g, " ")}
                            </p>
                          </div>
                          {idx < STATUS_PIPELINE.length - 1 && (
                            <div className={`h-0.5 flex-1 mb-4 ${isPast || (isDelivered && idx < 2) ? "bg-emerald-500" : "bg-slate-800"}`} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Role Operational Action Buttons */}
                <div className="flex items-center justify-between border-t border-slate-800 pt-4">
                  <span className="text-xs text-slate-400">
                    {order.actual_delivery ? `Delivered at: ${new Date(order.actual_delivery).toLocaleString()}` : `Created on: ${new Date(order.created_at).toLocaleDateString()}`}
                  </span>

                  <div className="flex gap-2">
                    {/* Admin Action: Mark Out For Delivery */}
                    {isAdmin && !isOutForDelivery && !isDelivered && (
                      <button
                        type="button"
                        onClick={() => handleMarkOutForDelivery(order.id)}
                        disabled={actioningId === order.id}
                        className="btn-primary text-xs px-4 py-2 font-bold shadow-lg shadow-indigo-500/20"
                      >
                        {actioningId === order.id ? "Dispatching…" : "Out for Delivery"}
                      </button>
                    )}

                    {/* Buyer Action: Got Delivery */}
                    {(isBuyer || isAdmin) && isOutForDelivery && (
                      <button
                        type="button"
                        onClick={() => handleGotDelivery(order.id)}
                        disabled={actioningId === order.id}
                        className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition shadow-lg shadow-emerald-600/30"
                      >
                        {actioningId === order.id ? "Confirming…" : "✓ Got Delivery"}
                      </button>
                    )}

                    {isDelivered && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-3 py-1.5 rounded-lg">
                        ✓ Order Completed & Delivered
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </AppShell>
  );
}
