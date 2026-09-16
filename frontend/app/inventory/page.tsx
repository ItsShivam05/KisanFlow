"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { AppShell } from "@/components/app-shell";

type InventoryItem = {
  id: string;
  product_name: string;
  total_quantity_kg: string | number;
  available_quantity_kg: string | number;
  reserved_quantity_kg?: string | number;
  asking_price_per_kg: string | number;
  ai_reference_price?: string | number;
  demand_level?: string;
  price_difference?: number;
  review_status?: string;
  rejection_reason?: string;
  notes?: string;
  quality_grade: string;
  harvest_date: string;
  region?: string;
  supplier_name?: string;
  supplier_id?: string;
  status: string;
  created_at: string;
};

type PriceGuidanceData = {
  crop: string;
  region: string;
  quality_grade: string;
  reference_msp: {
    price_per_kg: number;
    price_per_quintal: number;
    is_official_msp: boolean;
    reference_label: string;
    source: string;
    year: string;
    season: string;
  };
  market_signal: {
    spot_price_per_kg: number;
    mandi_name: string;
    demand_level: string;
    supply_level: string;
    recent_price_trend: string;
  };
  ai_guidance: {
    recommended_price_per_kg: number;
    suggested_range: {
      min_price_per_kg: number;
      max_price_per_kg: number;
    };
    reason: string;
  };
};

const products = [
  { id: "10000000-0000-4000-8000-000000000001", name: "Tomato" },
  { id: "10000000-0000-4000-8000-000000000002", name: "Potato" },
  { id: "10000000-0000-4000-8000-000000000003", name: "Onion" },
  { id: "10000000-0000-4000-8000-000000000004", name: "Brinjal" },
  { id: "10000000-0000-4000-8000-000000000005", name: "Cauliflower" },
  { id: "10000000-0000-4000-8000-000000000006", name: "Cabbage" },
  { id: "10000000-0000-4000-8000-000000000007", name: "Green Chilli" },
  { id: "10000000-0000-4000-8000-000000000008", name: "Capsicum" },
  { id: "10000000-0000-4000-8000-000000000009", name: "Okra (Bhindi)" },
  { id: "10000000-0000-4000-8000-000000000010", name: "Carrot" },
  { id: "10000000-0000-4000-8000-000000000011", name: "Cucumber" },
  { id: "10000000-0000-4000-8000-000000000012", name: "Green Peas" },
];

function getReviewBadge(status: string = "PENDING") {
  switch (status) {
    case "APPROVED":
      return "bg-emerald-950/60 text-emerald-300 border-emerald-500/30";
    case "REJECTED":
      return "bg-rose-950/60 text-rose-300 border-rose-500/30";
    case "PENDING":
    default:
      return "bg-amber-950/60 text-amber-300 border-amber-500/30";
  }
}

export default function InventoryPage() {
  const router = useRouter();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Filters for Admin view
  const [selectedCrop, setSelectedCrop] = useState("ALL");
  const [selectedRegion, setSelectedRegion] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Rejection Modal for Admin
  const [rejectingItem, setRejectingItem] = useState<InventoryItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processingAction, setProcessingAction] = useState(false);

  // Ask Again Modal for Farmer
  const [resubmittingItem, setResubmittingItem] = useState<InventoryItem | null>(null);
  const [newAskingPrice, setNewAskingPrice] = useState("");
  const [newQuantity, setNewQuantity] = useState("");
  const [resubmitNotes, setResubmitNotes] = useState("");

  /* Farmer form */
  const [form, setForm] = useState({
    product_id: products[0].id,
    total_quantity_kg: "",
    asking_price_per_kg: "",
    quality_grade: "A",
    harvest_date: new Date().toISOString().slice(0, 10),
    region: "Patna",
    notes: "",
  });

  // Real-time AI Price Guidance State
  const [guidance, setGuidance] = useState<PriceGuidanceData | null>(null);
  const [loadingGuidance, setLoadingGuidance] = useState(false);

  const selectedProdName = products.find((p) => p.id === form.product_id)?.name || "Tomato";

  // Fetch AI Price Guidance whenever crop, region or quality changes
  useEffect(() => {
    async function fetchGuidance() {
      setLoadingGuidance(true);
      try {
        const data = await apiRequest<PriceGuidanceData>(
          `/pricing/guidance?commodity=${encodeURIComponent(selectedProdName)}&region=${encodeURIComponent(form.region)}&quality_grade=${encodeURIComponent(form.quality_grade)}`
        );
        setGuidance(data);
      } catch (err) {
        console.error("Failed to load price guidance:", err);
      } finally {
        setLoadingGuidance(false);
      }
    }
    void fetchGuidance();
  }, [form.product_id, form.region, form.quality_grade, selectedProdName]);

  async function load() {
    try {
      const data = await apiRequest<InventoryItem[]>("/inventory");
      setItems(data || []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load inventory.");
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

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      await apiRequest("/inventory", { method: "POST", body: JSON.stringify(form) });
      setMessage("Supply request submitted! Status: PENDING ADMIN REVIEW. AI Price guidance attached.");
      setForm({ ...form, total_quantity_kg: "", asking_price_per_kg: "", notes: "" });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to submit supply request.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminApprove(item: InventoryItem) {
    setProcessingAction(true);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/inventory/${item.id}/approve`, { method: "PATCH" });
      setMessage(`Approved ${item.product_name} (${item.total_quantity_kg} kg) at farmer asking price ₹${item.asking_price_per_kg}/kg.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to approve supply.");
    } finally {
      setProcessingAction(false);
    }
  }

  async function handleAdminRejectSubmit() {
    if (!rejectingItem) return;
    if (!rejectionReason.trim()) {
      setError("Admin rejection reason is mandatory.");
      return;
    }
    setProcessingAction(true);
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
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to reject supply.");
    } finally {
      setProcessingAction(false);
    }
  }

  async function handleFarmerAskAgainSubmit() {
    if (!resubmittingItem) return;
    if (!newAskingPrice || Number(newAskingPrice) <= 0) {
      setError("Please specify a valid asking price.");
      return;
    }
    setProcessingAction(true);
    setError("");
    setMessage("");
    try {
      await apiRequest(`/inventory/${resubmittingItem.id}/resubmit`, {
        method: "POST",
        body: JSON.stringify({
          asking_price_per_kg: Number(newAskingPrice),
          quantity_kg: newQuantity ? Number(newQuantity) : Number(resubmittingItem.total_quantity_kg),
          notes: resubmitNotes || `Resubmitted price request at ₹${newAskingPrice}/kg`,
        }),
      });
      setMessage(`New price request submitted for ${resubmittingItem.product_name} at ₹${newAskingPrice}/kg. Previous rejection preserved in history.`);
      setResubmittingItem(null);
      setNewAskingPrice("");
      setNewQuantity("");
      setResubmitNotes("");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to resubmit request.");
    } finally {
      setProcessingAction(false);
    }
  }

  const isAdmin = userRole === "ADMIN";
  const isFarmerOrFpo = userRole === "FARMER" || userRole === "FPO";

  // Calculations for Admin overview
  const totalAvailableKg = items.reduce(
    (acc, curr) => acc + (parseFloat(String(curr.available_quantity_kg)) || 0),
    0
  );
  const totalValueInr = items.reduce(
    (acc, curr) =>
      acc +
      (parseFloat(String(curr.available_quantity_kg)) || 0) *
        (parseFloat(String(curr.asking_price_per_kg)) || 0),
    0
  );

  // Group by vegetable/crop for Admin
  const cropAggregates = items.reduce((acc: Record<string, { totalKg: number; lots: number; minPrice: number; maxPrice: number }>, item) => {
    const cropName = item.product_name || "Unknown";
    const qty = parseFloat(String(item.available_quantity_kg)) || 0;
    const price = parseFloat(String(item.asking_price_per_kg)) || 0;

    if (!acc[cropName]) {
      acc[cropName] = { totalKg: 0, lots: 0, minPrice: price, maxPrice: price };
    }
    acc[cropName].totalKg += qty;
    acc[cropName].lots += 1;
    acc[cropName].minPrice = Math.min(acc[cropName].minPrice, price);
    acc[cropName].maxPrice = Math.max(acc[cropName].maxPrice, price);
    return acc;
  }, {});

  // Distinct regions
  const availableRegions = Array.from(
    new Set(items.map((i) => i.region).filter(Boolean) as string[])
  );

  // Filtered items for Admin table
  const filteredItems = items.filter((item) => {
    const matchesCrop = selectedCrop === "ALL" || (item.product_name || "").toLowerCase() === selectedCrop.toLowerCase();
    const matchesRegion = selectedRegion === "ALL" || (item.region || "").toLowerCase() === selectedRegion.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      (item.product_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.supplier_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.region || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCrop && matchesRegion && matchesSearch;
  });

  return (
    <AppShell backHref="/dashboard" backLabel="Dashboard">
      <div className="mt-6">
        <p className="eyebrow">
          {isAdmin ? "Central Hub Operations" : isFarmerOrFpo ? "Farmer Supply & Asking Price" : "Market Inventory"}
        </p>
        <h1 className="page-title text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {isAdmin ? "Farmer Produce & Supply Review" : isFarmerOrFpo ? "Submit Product & Asking Price" : "Vegetable Inventory"}
        </h1>
        <p className="mt-2 text-slate-400 text-sm sm:text-base">
          {isAdmin
            ? "Review farmer asking prices against AI Reference Price guidance, verify mandi arrivals, and approve or reject supply requests with reasons."
            : "Submit your produce with your desired asking price. AI provides reference market guidance, but you set your exact price for Admin review."}
        </p>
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

      {/* ──────────────────────────────────────────────────────────── */}
      {/* ADMIN INVENTORY OVERVIEW DASHBOARD */}
      {/* ──────────────────────────────────────────────────────────── */}
      {isAdmin ? (
        <div className="mt-8 space-y-8">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="card p-5 bg-[#101728] border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Produce Available</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-indigo-400">
                {(totalAvailableKg / 100).toFixed(1)}{" "}
                <span className="text-sm font-medium text-slate-400">Qtl</span>
              </p>
              <p className="mt-1 text-xs text-slate-400">{totalAvailableKg.toLocaleString()} kg active in network</p>
            </div>

            <div className="card p-5 bg-[#101728] border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Supply Lots</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-white">{items.length}</p>
              <p className="mt-1 text-xs text-slate-400">Listed across verified farmers</p>
            </div>

            <div className="card p-5 bg-[#101728] border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Vegetable Varieties</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-cyan-400">{Object.keys(cropAggregates).length}</p>
              <p className="mt-1 text-xs text-slate-400">Distinct horticultural crops</p>
            </div>

            <div className="card p-5 bg-[#101728] border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Est. Inventory Value</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-amber-400">
                ₹{Math.round(totalValueInr).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-400">At farmer asking rates</p>
            </div>
          </div>

          {/* Detailed Lots Table with Approval Actions */}
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#101728] shadow-sm">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Farmer Price Requests & Supply Lots</h2>
              <span className="text-xs text-slate-400">{items.length} total requests</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0c1222] text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Farmer / FPO</th>
                    <th className="px-3 py-3 font-semibold">Vegetable</th>
                    <th className="px-3 py-3 font-semibold text-right">Quantity</th>
                    <th className="px-3 py-3 font-semibold text-right">Farmer Asking</th>
                    <th className="px-3 py-3 font-semibold text-right">AI Ref. Price</th>
                    <th className="px-3 py-3 font-semibold text-right">Difference</th>
                    <th className="px-3 py-3 font-semibold">Demand</th>
                    <th className="px-3 py-3 font-semibold">Review Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Admin Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500">
                        No farmer supply requests match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const asking = Number(item.asking_price_per_kg);
                      const aiRef = Number(item.ai_reference_price || item.asking_price_per_kg);
                      const diff = Math.round((asking - aiRef) * 10) / 10;
                      const status = item.review_status || "PENDING";
                      return (
                        <tr key={item.id} className="hover:bg-slate-800/40 transition">
                          <td className="px-4 py-3">
                            <p className="font-bold text-white">{item.supplier_name || "Farmer"}</p>
                            <p className="text-[10px] text-slate-500 font-mono">{item.region || "Patna"}</p>
                          </td>
                          <td className="px-3 py-3 font-bold text-white">{item.product_name}</td>
                          <td className="px-3 py-3 text-right font-bold text-indigo-400">
                            {Number(item.total_quantity_kg).toLocaleString()} kg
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
                          <td className="px-3 py-3">
                            <span className="text-[11px] font-semibold text-indigo-300">
                              {item.demand_level || "High"}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${getReviewBadge(status)}`}>
                              {status}
                            </span>
                            {item.rejection_reason && (
                              <p className="text-[10px] text-rose-400 mt-1 max-w-xs truncate" title={item.rejection_reason}>
                                Reason: {item.rejection_reason}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {status === "PENDING" ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAdminApprove(item)}
                                  disabled={processingAction}
                                  className="rounded-lg bg-emerald-600/30 border border-emerald-500/50 px-2.5 py-1 text-xs font-bold text-emerald-200 hover:bg-emerald-600/50 transition shadow-xs"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectingItem(item);
                                    setRejectionReason("");
                                  }}
                                  disabled={processingAction}
                                  className="rounded-lg bg-rose-600/30 border border-rose-500/50 px-2.5 py-1 text-xs font-bold text-rose-200 hover:bg-rose-600/50 transition shadow-xs"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-500 font-medium">Reviewed</span>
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
        </div>
      ) : (
        /* ──────────────────────────────────────────────────────────── */
        /* FARMER / FPO PRODUCE SUBMISSION & INVENTORY VIEW             */
        /* ──────────────────────────────────────────────────────────── */
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          {/* List Produce Form with AI Price Guidance */}
          <div className="card p-6 lg:col-span-1 bg-[#101728] border-slate-800">
            <h2 className="text-lg font-bold text-white">Submit Supply & Asking Price</h2>
            <p className="mt-1 text-xs text-slate-400">
              Submit your harvest request to KisanFlow Admin. You may ask for ANY price. AI provides reference guidance for Admin review.
            </p>

            <form className="mt-5 space-y-4" onSubmit={submit}>
              <div>
                <label className="text-xs font-semibold text-slate-300" htmlFor="inv-product">
                  Vegetable Crop
                </label>
                <select
                  id="inv-product"
                  className="field mt-1 text-sm font-medium"
                  value={form.product_id}
                  onChange={(e) => setForm({ ...form, product_id: e.target.value })}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#0f172a]">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300" htmlFor="inv-region">
                    Location / Mandi
                  </label>
                  <select
                    id="inv-region"
                    className="field mt-1 text-xs"
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value })}
                  >
                    <option value="Patna" className="bg-[#0f172a]">Patna</option>
                    <option value="Ranchi" className="bg-[#0f172a]">Ranchi</option>
                    <option value="Hazaribagh" className="bg-[#0f172a]">Hazaribagh</option>
                    <option value="Muzaffarpur" className="bg-[#0f172a]">Muzaffarpur</option>
                    <option value="Gaya" className="bg-[#0f172a]">Gaya</option>
                    <option value="Dhanbad" className="bg-[#0f172a]">Dhanbad</option>
                    <option value="Jamshedpur" className="bg-[#0f172a]">Jamshedpur</option>
                    <option value="Varanasi" className="bg-[#0f172a]">Varanasi</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300" htmlFor="inv-grade">
                    Quality Grade
                  </label>
                  <select
                    id="inv-grade"
                    className="field mt-1 text-xs"
                    value={form.quality_grade}
                    onChange={(e) => setForm({ ...form, quality_grade: e.target.value })}
                  >
                    <option value="A" className="bg-[#0f172a]">Grade A (Premium)</option>
                    <option value="B" className="bg-[#0f172a]">Grade B (Standard)</option>
                    <option value="C" className="bg-[#0f172a]">Grade C (Commercial)</option>
                  </select>
                </div>
              </div>

              {/* ── AI PRICE GUIDANCE & MSP BOX ── */}
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/30 p-3.5 text-xs backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-indigo-300 text-[10px] flex items-center gap-1.5">
                    <span className="text-indigo-400">⚡</span> AI Price Guidance & Market Signal
                  </span>
                  {loadingGuidance && <span className="text-[10px] text-slate-400 animate-pulse">Calculating…</span>}
                </div>

                {guidance && (
                  <div className="mt-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px] border-b border-indigo-500/20 pb-1.5">
                      <span className="text-slate-400">{guidance.reference_msp.reference_label}:</span>
                      <span className="font-bold text-white">₹{guidance.reference_msp.price_per_kg}/kg</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] border-b border-indigo-500/20 pb-1.5">
                      <span className="text-slate-400">Current Demand:</span>
                      <span className="font-semibold text-indigo-300">{guidance.market_signal.demand_level}</span>
                    </div>

                    <div className="mt-2 rounded-lg bg-[#0d1322] p-2.5 border border-indigo-500/30">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-semibold">AI Reference Price</p>
                          <p className="text-base font-bold text-indigo-400">₹{guidance.ai_guidance.recommended_price_per_kg}/kg</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, asking_price_per_kg: String(guidance.ai_guidance.recommended_price_per_kg) })}
                          className="rounded-lg border border-indigo-500/50 bg-indigo-600/30 px-2 py-1 text-[10px] font-bold text-indigo-200 hover:bg-indigo-600/50 transition"
                        >
                          Use Ref Price
                        </button>
                      </div>
                      <p className="mt-1.5 text-[10px] text-slate-400 leading-relaxed italic">
                        "{guidance.ai_guidance.reason}"
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300" htmlFor="inv-qty">
                    Quantity (kg)
                  </label>
                  <input
                    id="inv-qty"
                    type="number"
                    min="1"
                    required
                    className="field mt-1 text-sm font-semibold"
                    placeholder="e.g. 100"
                    value={form.total_quantity_kg}
                    onChange={(e) => setForm({ ...form, total_quantity_kg: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300" htmlFor="inv-price">
                    Your Asking Price (₹/kg)
                  </label>
                  <input
                    id="inv-price"
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    className="field mt-1 text-sm font-bold text-indigo-300"
                    placeholder="e.g. 25"
                    value={form.asking_price_per_kg}
                    onChange={(e) => setForm({ ...form, asking_price_per_kg: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300" htmlFor="inv-notes">
                  Optional Note / Freshness Details
                </label>
                <input
                  id="inv-notes"
                  type="text"
                  className="field mt-1 text-xs"
                  placeholder="e.g. Fresh organic harvest, picked today morning"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full text-xs font-semibold py-2.5 shadow-lg shadow-indigo-500/20">
                {submitting ? "Submitting to Admin…" : "Submit Supply Request for Admin Review"}
              </button>
            </form>
          </div>

          {/* Farmer's Listed Lots Table */}
          <div className="lg:col-span-2">
            <div className="card p-6 bg-[#101728] border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">Your Submitted Supply Requests</h2>
                  <p className="text-xs text-slate-400">Track approval status, AI reference prices, and admin feedback</p>
                </div>
                <span className="badge badge-stone text-xs">{items.length} requests</span>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-[#101728]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800 bg-[#0c1222] text-slate-400">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Vegetable</th>
                        <th className="px-3 py-3 font-semibold text-right">Quantity</th>
                        <th className="px-3 py-3 font-semibold text-right">Your Asking</th>
                        <th className="px-3 py-3 font-semibold text-right">AI Reference</th>
                        <th className="px-3 py-3 font-semibold">Status & Feedback</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {items.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-500">
                            No supply requests submitted yet.
                          </td>
                        </tr>
                      ) : (
                        items.map((item) => {
                          const status = item.review_status || "PENDING";
                          return (
                            <tr key={item.id} className="hover:bg-slate-800/40 transition">
                              <td className="px-4 py-3">
                                <p className="font-bold text-white">{item.product_name}</p>
                                <p className="text-[10px] text-slate-500">{item.region || "Patna"} • Grade {item.quality_grade}</p>
                              </td>
                              <td className="px-3 py-3 text-right font-bold text-indigo-400">
                                {Number(item.total_quantity_kg).toLocaleString()} kg
                              </td>
                              <td className="px-3 py-3 text-right font-bold text-slate-100">
                                ₹{Number(item.asking_price_per_kg).toFixed(2)}/kg
                              </td>
                              <td className="px-3 py-3 text-right text-cyan-300 font-medium">
                                ₹{Number(item.ai_reference_price || item.asking_price_per_kg).toFixed(2)}/kg
                              </td>
                              <td className="px-3 py-3">
                                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${getReviewBadge(status)}`}>
                                  {status}
                                </span>
                                {status === "REJECTED" && item.rejection_reason && (
                                  <p className="text-[10px] text-rose-400 mt-1 max-w-xs leading-tight">
                                    <strong>Reason:</strong> {item.rejection_reason}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {status === "REJECTED" ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setResubmittingItem(item);
                                        setNewAskingPrice(String(item.ai_reference_price || item.asking_price_per_kg));
                                        setNewQuantity(String(item.total_quantity_kg));
                                        setResubmitNotes("");
                                      }}
                                      className="rounded-lg bg-indigo-600/30 border border-indigo-500/50 px-2.5 py-1 text-[11px] font-bold text-indigo-200 hover:bg-indigo-600/50 transition shadow-xs"
                                    >
                                      Ask Again
                                    </button>
                                  </div>
                                ) : status === "APPROVED" ? (
                                  <span className="text-[11px] font-semibold text-emerald-400">✓ In Orders</span>
                                ) : (
                                  <span className="text-[11px] text-amber-300">Under Review</span>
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
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────── */}
      {/* ADMIN REJECTION MODAL WITH MANDATORY REASON                  */}
      {/* ──────────────────────────────────────────────────────────── */}
      {rejectingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#101728] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Reject Farmer Supply Request</h3>
            <p className="mt-1 text-xs text-slate-400">
              Provide a clear reason for rejecting <strong>{rejectingItem.product_name}</strong> ({rejectingItem.total_quantity_kg} kg @ ₹{rejectingItem.asking_price_per_kg}/kg).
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
                disabled={processingAction}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 transition shadow-lg shadow-rose-600/30"
              >
                {processingAction ? "Submitting Rejection…" : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────── */}
      {/* FARMER "ASK AGAIN" / RESUBMIT MODAL                          */}
      {/* ──────────────────────────────────────────────────────────── */}
      {resubmittingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#101728] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">Resubmit Price Request</span>
                <h3 className="text-base font-bold text-white mt-0.5">Ask Again for {resubmittingItem.product_name}</h3>
              </div>
              <button onClick={() => setResubmittingItem(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="mt-3 p-3 rounded-lg bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300">
              <p className="font-semibold">Previous Rejection Reason:</p>
              <p className="mt-0.5 text-slate-300 italic">"{resubmittingItem.rejection_reason || "Price above guidance"}"</p>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold">New Asking Price (₹/kg)</label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={newAskingPrice}
                  onChange={(e) => setNewAskingPrice(e.target.value)}
                  className="field mt-1 text-sm font-bold text-indigo-300 w-full"
                  placeholder="e.g. 24"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold">Quantity (kg)</label>
                <input
                  type="number"
                  required
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(e.target.value)}
                  className="field mt-1 text-xs w-full"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold">Note / Adjustment Reason</label>
                <input
                  type="text"
                  value={resubmitNotes}
                  onChange={(e) => setResubmitNotes(e.target.value)}
                  placeholder="e.g. Adjusted price closer to market guidance"
                  className="field mt-1 text-xs w-full"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setResubmittingItem(null)}
                className="rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleFarmerAskAgainSubmit}
                disabled={processingAction}
                className="btn-primary text-xs px-5 py-2 shadow-lg shadow-indigo-500/20"
              >
                {processingAction ? "Submitting…" : "Submit New Price Request"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
