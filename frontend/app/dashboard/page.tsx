"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import { AppShell } from "@/components/app-shell";

type User = { name: string; role: string };

type HubMetrics = {
  active_supplies_count: number;
  total_available_kg: number;
  open_requests_count: number;
  total_requested_kg: number;
  pending_matches_count: number;
  active_orders_count: number;
  estimated_procurement_value_inr: number;
  fulfillment_rate_percent: number;
};

type FarmerSupplyItem = {
  id: string;
  supplier_name: string;
  supplier_id: string;
  product_name: string;
  total_quantity_kg: number;
  available_quantity_kg: number;
  asking_price_per_kg: number;
  ai_reference_price?: number;
  demand_level?: string;
  price_difference?: number;
  review_status: string;
  rejection_reason?: string;
  quality_grade: string;
  harvest_date: string;
  region: string;
  created_at: string;
};

type BuyerRequestItem = {
  id: string;
  buyer_name: string;
  product_name: string;
  requested_quantity_kg: number;
  base_price_per_kg: number | null;
  route_cost_inr: number | null;
  gov_profit_inr: number | null;
  final_offer_price_per_kg: number | null;
  final_total_price_inr: number | null;
  nearest_warehouse: string | null;
  status: string;
  rejection_reason?: string;
  destination_region: string;
  created_at: string;
};

type OrderItem = {
  id: string;
  buyer_name?: string;
  product_name: string;
  quantity_kg: number;
  base_price_per_kg: number | null;
  route_cost_inr: number | null;
  gov_profit_inr: number | null;
  final_price_per_kg: number | null;
  status: string;
  total_amount: number;
  delivery_status?: string;
  created_at: string;
};

const roleCopy: Record<string, { greeting: string; description: string }> = {
  FARMER: {
    greeting: "Good to see you",
    description: "Submit produce at your asking price, review AI market guidance, track approval status, and manage orders.",
  },
  FPO: {
    greeting: "Good to see you",
    description: "Coordinate collective produce supply, aggregate farmer inventory, and plan dispatches.",
  },
  BUYER: {
    greeting: "Good to see you",
    description: "Source fresh produce with transparent algorithmic pricing (base reference + nearest warehouse route + 1% statutory government margin).",
  },
  CONSUMER: {
    greeting: "Good to see you",
    description: "Explore fresh, traceable produce directly from local growers.",
  },
  ADMIN: {
    greeting: "Central Hub Operations",
    description: "Review farmer asking prices against AI guidance, monitor buyer procurement demands, and dispatch accepted orders.",
  },
};

const roleActions: Record<string, { label: string; description: string; href: string }[]> = {
  FARMER: [
    { label: "Crop Planning", description: "AI crop demand forecasting & acreage advice", href: "/crop-planning" },
    { label: "Price Intelligence", description: "Mandi price forecasting & net profit advisor", href: "/price-intelligence" },
    { label: "Submit Supply", description: "Submit produce with custom asking price", href: "/inventory" },
    { label: "Orders", description: "View purchase orders placed for your harvest", href: "/orders" },
    { label: "History", description: "Database audit trail of approvals & rejections", href: "/history" },
    { label: "Impact", description: "Review network performance and waste reduction", href: "/impact" },
  ],
  BUYER: [
    { label: "New Requirement", description: "Select crop & quantity for transparent calculation", href: "/procurement/new" },
    { label: "Procurement Hub", description: "Review open requests and accept/reject offers", href: "/procurement" },
    { label: "Orders & Delivery", description: "Track active dispatches & confirm delivery receipt", href: "/orders" },
    { label: "History", description: "Complete record of accepted & rejected demands", href: "/history" },
    { label: "Impact Metrics", description: "Review sustainable sourcing savings", href: "/impact" },
  ],
  ADMIN: [
    { label: "Farmer Supplies", description: "Approve/reject farmer price requests", href: "/inventory" },
    { label: "Buyer Requests", description: "Monitor procurement requirements & offers", href: "/procurement" },
    { label: "Price Intelligence", description: "Mandi price signals, trends & reference models", href: "/price-intelligence" },
    { label: "Orders", description: "Inspect accepted orders & mark out for delivery", href: "/orders" },
    { label: "History", description: "Audit trail across farmers, buyers & orders", href: "/history" },
    { label: "Impact Metrics", description: "Network performance, GMV, and logistics savings", href: "/impact" },
  ],
  FPO: [
    { label: "Crop Planning", description: "Regional crop demand & acreage advice", href: "/crop-planning" },
    { label: "Price Intelligence", description: "Mandi price forecasts & multi-market allocation", href: "/price-intelligence" },
    { label: "Collective Inventory", description: "Submit collective inventory for review", href: "/inventory" },
    { label: "Orders", description: "Track and manage all orders", href: "/orders" },
    { label: "History", description: "Database audit trail", href: "/history" },
    { label: "Impact Metrics", description: "Network impact and earnings", href: "/impact" },
  ],
  CONSUMER: [
    { label: "My Orders", description: "View your order history", href: "/orders" },
    { label: "History", description: "Transaction history", href: "/history" },
    { label: "Impact Metrics", description: "See KisanFlow's network impact", href: "/impact" },
  ],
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

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  // Admin Central Hub States
  const [metrics, setMetrics] = useState<HubMetrics | null>(null);
  const [supplies, setSupplies] = useState<FarmerSupplyItem[]>([]);
  const [requests, setRequests] = useState<BuyerRequestItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [actioningId, setActioningId] = useState<string | null>(null);

  // Admin Rejection Modal
  const [rejectingItem, setRejectingItem] = useState<FarmerSupplyItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  async function loadAdminHubData() {
    try {
      const [met, sup, req, ord] = await Promise.all([
        apiRequest<HubMetrics>("/hub/metrics"),
        apiRequest<FarmerSupplyItem[]>("/inventory"),
        apiRequest<BuyerRequestItem[]>("/procurement-requests"),
        apiRequest<OrderItem[]>("/orders"),
      ]);
      setMetrics(met);
      setSupplies(sup || []);
      setRequests(req || []);
      setOrders(ord || []);
    } catch (err) {
      console.error("Admin hub load error:", err);
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("kisanflow_token");
    if (!token) {
      router.replace("/login");
      return;
    }
    apiRequest<{ user: User }>("/auth/me")
      .then((data) => {
        setUser(data.user);
        if (data.user.role === "ADMIN") {
          void loadAdminHubData();
        }
      })
      .catch((caught) => {
        localStorage.removeItem("kisanflow_token");
        setError(caught instanceof Error ? caught.message : "Session ended. Please log in again.");
        setTimeout(() => router.replace("/login"), 1400);
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleAdminApprove(item: FarmerSupplyItem) {
    setActioningId(item.id);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/inventory/${item.id}/approve`, { method: "PATCH" });
      setMessage(`Approved ${item.product_name} (${item.total_quantity_kg} kg) at farmer asking price ₹${item.asking_price_per_kg}/kg.`);
      await loadAdminHubData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to approve supply.");
    } finally {
      setActioningId(null);
    }
  }

  async function handleAdminRejectSubmit() {
    if (!rejectingItem) return;
    if (!rejectionReason.trim()) {
      setError("Admin rejection reason is mandatory.");
      return;
    }
    setActioningId(rejectingItem.id);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/inventory/${rejectingItem.id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ rejection_reason: rejectionReason }),
      });
      setMessage(`Rejected supply for ${rejectingItem.product_name}. Reason stored in database.`);
      setRejectingItem(null);
      setRejectionReason("");
      await loadAdminHubData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to reject supply.");
    } finally {
      setActioningId(null);
    }
  }

  async function handleMarkOutForDelivery(orderId: string) {
    setActioningId(orderId);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/orders/${orderId}/out-for-delivery`, { method: "PATCH" });
      setMessage(`Order #${orderId.slice(0, 8)} is now OUT FOR DELIVERY.`);
      await loadAdminHubData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to update order status.");
    } finally {
      setActioningId(null);
    }
  }

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#080c16]">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          <p className="text-sm">Loading your workspace…</p>
        </div>
      </main>
    );
  }

  if (!user) return null;

  const content = roleCopy[user.role] || roleCopy.CONSUMER;
  const actions = roleActions[user.role] || roleActions.CONSUMER;
  const firstName = user.name.split(" ")[0];
  const isAdmin = user.role === "ADMIN";

  return (
    <AppShell>
      {/* ── Greeting & Eyebrow ── */}
      <div>
        <p className="eyebrow">{content.greeting}</p>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
          {isAdmin ? "KisanFlow Central Marketplace Hub" : `${firstName}.`}
        </h1>
        <p className="mt-2 text-slate-400 text-sm sm:text-base">{content.description}</p>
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

      {/* ════════════════════════════════════════════════════════════════ */}
      {/* ADMIN CENTRAL OPERATIONAL HUB (SECTIONS A, B, C)                 */}
      {/* ════════════════════════════════════════════════════════════════ */}
      {isAdmin && (
        <div className="mt-8 space-y-10">
          {/* Operational Metrics */}
          <section>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Central Hub Operational Signals (Database Live)
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="card p-4 bg-[#101728] border-slate-800">
                <p className="text-xs font-semibold uppercase text-slate-400">Active Farmer Supplies</p>
                <p className="mt-1 text-2xl font-bold text-indigo-400">{metrics?.active_supplies_count ?? supplies.length}</p>
                <p className="text-[11px] text-slate-500">Live harvest lots listed</p>
              </div>
              <div className="card p-4 bg-[#101728] border-slate-800">
                <p className="text-xs font-semibold uppercase text-slate-400">Buyer Requests</p>
                <p className="mt-1 text-2xl font-bold text-cyan-400">{metrics?.open_requests_count ?? requests.length}</p>
                <p className="text-[11px] text-slate-500">Active procurement demands</p>
              </div>
              <div className="card p-4 bg-[#101728] border-slate-800">
                <p className="text-xs font-semibold uppercase text-slate-400">Active Orders</p>
                <p className="mt-1 text-2xl font-bold text-emerald-400">{metrics?.active_orders_count ?? orders.length}</p>
                <p className="text-[11px] text-slate-500">Confirmed & in transit</p>
              </div>
              <div className="card p-4 bg-[#101728] border-slate-800">
                <p className="text-xs font-semibold uppercase text-slate-400">Est. Network GMV</p>
                <p className="mt-1 text-2xl font-bold text-amber-400">
                  ₹{((metrics?.estimated_procurement_value_inr ?? 0) / 1000).toFixed(1)}k
                </p>
                <p className="text-[11px] text-slate-500">Total transaction volume</p>
              </div>
            </div>
          </section>

          {/* SECTION A — FARMER SUPPLIES / PRICE REQUESTS */}
          <section>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">Section A</span>
                <h2 className="text-lg font-bold text-white mt-0.5">Farmer Supplies & Price Requests</h2>
                <p className="text-xs text-slate-400">Review farmer asking prices against AI Reference guidance and decide on approval/rejection</p>
              </div>
              <Link href="/inventory" className="text-xs font-semibold text-indigo-400 hover:underline">
                All Supplies →
              </Link>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-[#101728] shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 bg-[#0c1222] text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Farmer</th>
                      <th className="px-3 py-3 font-semibold">Produce</th>
                      <th className="px-3 py-3 font-semibold text-right">Quantity</th>
                      <th className="px-3 py-3 font-semibold text-right">Farmer Asks</th>
                      <th className="px-3 py-3 font-semibold text-right">AI Ref. Price</th>
                      <th className="px-3 py-3 font-semibold text-right">Difference</th>
                      <th className="px-3 py-3 font-semibold">Demand</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Admin Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {supplies.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-6 text-center text-slate-500">No farmer supplies submitted yet.</td>
                      </tr>
                    ) : (
                      supplies.slice(0, 6).map((s) => {
                        const asking = Number(s.asking_price_per_kg);
                        const aiRef = Number(s.ai_reference_price || s.asking_price_per_kg);
                        const diff = Math.round((asking - aiRef) * 10) / 10;
                        const status = s.review_status || "PENDING";
                        return (
                          <tr key={s.id} className="hover:bg-slate-800/40 transition">
                            <td className="px-4 py-3">
                              <p className="font-bold text-white">{s.supplier_name || "Farmer"}</p>
                              <p className="text-[10px] text-slate-500 font-mono">{s.region || "Patna"}</p>
                            </td>
                            <td className="px-3 py-3 font-bold text-white">{s.product_name}</td>
                            <td className="px-3 py-3 text-right font-bold text-indigo-400">
                              {Number(s.total_quantity_kg).toLocaleString()} kg
                            </td>
                            <td className="px-3 py-3 text-right font-bold text-slate-100">
                              ₹{asking.toFixed(2)}/kg
                            </td>
                            <td className="px-3 py-3 text-right text-cyan-300 font-semibold">
                              ₹{aiRef.toFixed(2)}/kg
                            </td>
                            <td className="px-3 py-3 text-right font-semibold">
                              <span className={diff > 0 ? "text-amber-400" : diff < 0 ? "text-emerald-400" : "text-slate-400"}>
                                {diff > 0 ? `+₹${diff}` : diff < 0 ? `-₹${Math.abs(diff)}` : "₹0.0"}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-indigo-300 font-medium">
                              {s.demand_level || "High"}
                            </td>
                            <td className="px-3 py-3">
                              <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold border ${getBadge(status)}`}>
                                {status}
                              </span>
                              {s.rejection_reason && (
                                <p className="text-[10px] text-rose-400 mt-0.5 truncate max-w-xs">{s.rejection_reason}</p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {status === "PENDING" ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleAdminApprove(s)}
                                    disabled={actioningId === s.id}
                                    className="rounded-lg bg-emerald-600/30 border border-emerald-500/50 px-2 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-600/50 transition"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingItem(s);
                                      setRejectionReason("");
                                    }}
                                    disabled={actioningId === s.id}
                                    className="rounded-lg bg-rose-600/30 border border-rose-500/50 px-2 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-600/50 transition"
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-500">Reviewed</span>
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
          </section>

          {/* SECTION B — BUYER REQUESTS */}
          <section>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">Section B</span>
                <h2 className="text-lg font-bold text-white mt-0.5">Buyer Demands & Calculated Pricing Offers</h2>
                <p className="text-xs text-slate-400">Transparent 4-component calculation: Base Reference + Nearest Warehouse Route + 1% Govt Margin</p>
              </div>
              <Link href="/procurement" className="text-xs font-semibold text-cyan-400 hover:underline">
                All Demands →
              </Link>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-[#101728] shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 bg-[#0c1222] text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Buyer</th>
                      <th className="px-3 py-3 font-semibold">Vegetable</th>
                      <th className="px-3 py-3 font-semibold text-right">Demand</th>
                      <th className="px-3 py-3 font-semibold text-right">Base Price</th>
                      <th className="px-3 py-3 font-semibold text-right">Route Cost</th>
                      <th className="px-3 py-3 font-semibold text-right">Govt Profit (1%)</th>
                      <th className="px-3 py-3 font-semibold text-right">Final Offer</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {requests.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-6 text-center text-slate-500">No buyer requests submitted yet.</td>
                      </tr>
                    ) : (
                      requests.slice(0, 6).map((r) => (
                        <tr key={r.id} className="hover:bg-slate-800/40 transition">
                          <td className="px-4 py-3">
                            <p className="font-bold text-white">{r.buyer_name || "Buyer Org"}</p>
                            <p className="text-[10px] text-slate-500 font-mono">{r.destination_region || "Patna"}</p>
                          </td>
                          <td className="px-3 py-3 font-bold text-white">{r.product_name}</td>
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
                            <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold border ${getBadge(r.status)}`}>
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* SECTION C — ORDERS & DISPATCH LOGISTICS */}
          <section>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Section C</span>
                <h2 className="text-lg font-bold text-white mt-0.5">Orders & Fulfillment Pipeline</h2>
                <p className="text-xs text-slate-400">Accepted orders ready for transit dispatch and buyer delivery completion</p>
              </div>
              <Link href="/orders" className="text-xs font-semibold text-emerald-400 hover:underline">
                All Orders →
              </Link>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-[#101728] shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 bg-[#0c1222] text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Order ID</th>
                      <th className="px-3 py-3 font-semibold">Buyer</th>
                      <th className="px-3 py-3 font-semibold">Produce</th>
                      <th className="px-3 py-3 font-semibold text-right">Quantity</th>
                      <th className="px-3 py-3 font-semibold text-right">Total Amount</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Admin Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-slate-500">No active orders in pipeline.</td>
                      </tr>
                    ) : (
                      orders.slice(0, 6).map((o) => {
                        const status = o.status || "ACCEPTED";
                        return (
                          <tr key={o.id} className="hover:bg-slate-800/40 transition">
                            <td className="px-4 py-3 font-mono text-slate-400 text-[11px]">#{o.id.slice(0, 8)}</td>
                            <td className="px-3 py-3 font-medium text-slate-200">{o.buyer_name || "Buyer Org"}</td>
                            <td className="px-3 py-3 font-bold text-white">{o.product_name}</td>
                            <td className="px-3 py-3 text-right font-bold text-indigo-400">{Number(o.quantity_kg).toLocaleString()} kg</td>
                            <td className="px-3 py-3 text-right font-bold text-white">₹{Number(o.total_amount).toLocaleString()}</td>
                            <td className="px-3 py-3">
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${getBadge(status)}`}>
                                {status.replace(/_/g, " ")}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {status === "ACCEPTED" || status === "CONFIRMED" || status === "PROCESSING" ? (
                                <button
                                  type="button"
                                  onClick={() => handleMarkOutForDelivery(o.id)}
                                  disabled={actioningId === o.id}
                                  className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-indigo-500 transition shadow-xs"
                                >
                                  Out for Delivery
                                </button>
                              ) : status === "OUT_FOR_DELIVERY" ? (
                                <span className="text-[11px] text-blue-300 font-semibold">In Transit</span>
                              ) : (
                                <span className="text-[11px] text-emerald-400 font-semibold">✓ Delivered</span>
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
          </section>
        </div>
      )}

      {/* ── Quick navigation for all users ── */}
      <section className="mt-10">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Workspace Navigation
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {actions.map((act) => (
            <Link
              key={act.label}
              href={act.href}
              className="group card flex flex-col justify-between p-5 bg-[#101728] border-slate-800 transition hover:border-indigo-500/40 hover:bg-[#131d33]"
            >
              <div>
                <p className="font-bold text-white text-sm">{act.label}</p>
                <p className="mt-1 text-xs text-slate-400">{act.description}</p>
              </div>
              <span className="mt-4 text-xs font-semibold text-indigo-400 transition group-hover:underline">
                Open →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Admin Rejection Reason Modal */}
      {rejectingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#101728] p-6 shadow-2xl">
            <h3 className="text-base font-bold text-white">Reject Farmer Supply Request</h3>
            <p className="mt-1 text-xs text-slate-400">
              Provide a clear description for rejecting <strong>{rejectingItem.product_name}</strong> ({rejectingItem.total_quantity_kg} kg @ ₹{rejectingItem.asking_price_per_kg}/kg).
            </p>

            <div className="mt-4">
              <label className="text-xs font-semibold text-slate-300">Rejection Description / Reason (Mandatory)</label>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Requested price is significantly above current market guidance of ₹23/kg."
                className="field mt-1 text-xs w-full"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setRejectingItem(null)}
                className="rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAdminRejectSubmit}
                disabled={!!actioningId}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 transition shadow-lg shadow-rose-600/30"
              >
                {actioningId ? "Submitting…" : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
