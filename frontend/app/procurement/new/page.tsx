"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { AppShell } from "@/components/app-shell";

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

type CalculatedOffer = {
  product_id: string;
  product_name: string;
  requested_quantity_kg: number;
  base_price_per_kg: number;
  base_cost_inr: number;
  nearest_warehouse: string;
  warehouse_name: string;
  warehouse_distance_km: number;
  route_cost_inr: number;
  gov_profit_inr: number;
  gov_profit_percent: number;
  final_total_price_inr: number;
  final_offer_price_per_kg: number;
  ai_guidance_details?: {
    market_signal?: { demand_level: string; supply_level: string; spot_price_per_kg: number };
    reference_msp?: { price_per_kg: number; reference_label: string };
    ai_guidance?: { recommended_price_per_kg: number; reason: string };
  };
};

type CreatedRequest = {
  id: string;
  status: string;
  product_name: string;
  requested_quantity_kg: number;
  final_offer_price_per_kg: number;
  final_total_price_inr: number;
};

export default function NewProcurementPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [calculating, setCalculating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdReq, setCreatedReq] = useState<CreatedRequest | null>(null);

  const [form, setForm] = useState({
    product_name: "Tomato",
    requested_quantity_kg: "500",
    quality_requirement: "B",
    destination_region: "Patna",
    destination_name: "Central Receiving Hub",
    required_by: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
  });

  const [offer, setOffer] = useState<CalculatedOffer | null>(null);

  // Auto-calculate offer whenever product, quantity, region, or quality changes
  useEffect(() => {
    const qty = Number(form.requested_quantity_kg);
    if (!qty || qty <= 0) return;

    let isMounted = true;
    setCalculating(true);
    setError("");

    const timeout = setTimeout(async () => {
      try {
        const result = await apiRequest<CalculatedOffer>("/procurement/calculate-offer", {
          method: "POST",
          body: JSON.stringify({
            product_name: form.product_name,
            requested_quantity_kg: qty,
            destination_region: form.destination_region,
            quality_requirement: form.quality_requirement,
          }),
        });
        if (isMounted) setOffer(result);
      } catch (err) {
        if (isMounted) console.error("Price offer calculation failed:", err);
      } finally {
        if (isMounted) setCalculating(false);
      }
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timeout);
    };
  }, [form.product_name, form.requested_quantity_kg, form.destination_region, form.quality_requirement]);

  async function handleSubmitRequirement(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const created = await apiRequest<CreatedRequest>("/procurement-requests", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setCreatedReq(created);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to generate procurement offer.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAcceptOffer() {
    if (!createdReq) return;
    setSubmitting(true);
    setError("");
    try {
      await apiRequest(`/procurement-requests/${createdReq.id}/accept`, { method: "POST" });
      router.push("/orders");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to accept offer.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRejectOffer() {
    if (!createdReq) return;
    setSubmitting(true);
    setError("");
    try {
      await apiRequest(`/procurement-requests/${createdReq.id}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason: "Buyer declined calculated pricing offer" }),
      });
      router.push("/history");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to reject offer.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell backHref="/procurement" backLabel="Procurement Hub">
      <div className="mt-6">
        <p className="eyebrow">Buyer Sourcing & Procurement</p>
        <h1 className="page-title text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Create Vegetable Requirement
        </h1>
        <p className="mt-2 text-slate-400 text-sm">
          Select vegetable commodity and required volume. KisanFlow automatically calculates the transparent offer price based on ML market reference, nearest warehouse route logistics, and the 1% government profit component.
        </p>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-xs font-semibold text-rose-300">
          ✕ {error}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Step 1: Requirement Specification Form */}
        <div className="card p-6 bg-[#101728] border-slate-800">
          <h2 className="text-lg font-bold text-white">Requirement Details</h2>
          <p className="mt-1 text-xs text-slate-400">
            KisanFlow manages market pricing algorithmically. Buyers select quantity and location.
          </p>

          <form className="mt-5 space-y-4" onSubmit={handleSubmitRequirement}>
            <div>
              <label className="text-xs font-semibold text-slate-300" htmlFor="proc-product">
                Vegetable Commodity
              </label>
              <select
                id="proc-product"
                className="field mt-1 text-sm font-medium"
                value={form.product_name}
                disabled={!!createdReq}
                onChange={(e) => setForm({ ...form, product_name: e.target.value })}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.name} className="bg-[#0f172a]">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-300" htmlFor="proc-qty">
                  Required Quantity (kg)
                </label>
                <input
                  id="proc-qty"
                  type="number"
                  min="1"
                  required
                  disabled={!!createdReq}
                  className="field mt-1 text-sm font-bold text-indigo-400"
                  value={form.requested_quantity_kg}
                  onChange={(e) => setForm({ ...form, requested_quantity_kg: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300" htmlFor="proc-quality">
                  Minimum Quality Grade
                </label>
                <select
                  id="proc-quality"
                  className="field mt-1 text-xs"
                  disabled={!!createdReq}
                  value={form.quality_requirement}
                  onChange={(e) => setForm({ ...form, quality_requirement: e.target.value })}
                >
                  <option value="A" className="bg-[#0f172a]">Grade A (Premium)</option>
                  <option value="B" className="bg-[#0f172a]">Grade B (Standard)</option>
                  <option value="C" className="bg-[#0f172a]">Grade C (Commercial)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-300" htmlFor="proc-dest-region">
                  Delivery Region / Mandi
                </label>
                <select
                  id="proc-dest-region"
                  className="field mt-1 text-xs"
                  disabled={!!createdReq}
                  value={form.destination_region}
                  onChange={(e) => setForm({ ...form, destination_region: e.target.value })}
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
                <label className="text-xs font-semibold text-slate-300" htmlFor="proc-required-by">
                  Delivery Date
                </label>
                <input
                  id="proc-required-by"
                  type="date"
                  required
                  disabled={!!createdReq}
                  className="field mt-1 text-xs"
                  value={form.required_by}
                  onChange={(e) => setForm({ ...form, required_by: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300" htmlFor="proc-dest-name">
                Receiving Facility / Store Location
              </label>
              <input
                id="proc-dest-name"
                type="text"
                required
                disabled={!!createdReq}
                className="field mt-1 text-xs"
                value={form.destination_name}
                onChange={(e) => setForm({ ...form, destination_name: e.target.value })}
              />
            </div>

            {!createdReq && (
              <button
                type="submit"
                disabled={submitting || calculating}
                className="btn-primary w-full text-xs font-semibold py-2.5 shadow-lg shadow-indigo-500/20"
              >
                {submitting ? "Submitting Requirement…" : "Generate Transparent Offer"}
              </button>
            )}

            {createdReq && (
              <div className="rounded-lg bg-indigo-950/40 border border-indigo-500/30 p-3 text-xs text-indigo-300">
                ✓ Requirement registered (Request #{createdReq.id.slice(0, 8)}). Review the transparent price breakdown on the right to Accept or Reject.
              </div>
            )}
          </form>
        </div>

        {/* Step 2: KisanFlow Transparent Price Breakdown & Offer Panel */}
        <div>
          {offer ? (
            <div className="card p-6 bg-[#101728] border-indigo-500/30 shadow-xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                    KisanFlow Central Hub Pricing
                  </span>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {offer.product_name} — {offer.requested_quantity_kg.toLocaleString()} kg
                  </h3>
                </div>
                {calculating && (
                  <span className="text-xs text-indigo-400 animate-pulse">Recalculating…</span>
                )}
              </div>

              {/* 4-Component Mathematical Price Breakdown */}
              <div className="space-y-3 text-xs">
                {/* 1. Base ML / Reference Price */}
                <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-200">1. Base AI / Reference Price</p>
                    <p className="text-[11px] text-slate-400">
                      ₹{offer.base_price_per_kg.toFixed(2)}/kg × {offer.requested_quantity_kg} kg
                    </p>
                  </div>
                  <p className="font-bold text-white tabular-nums text-sm">
                    ₹{offer.base_cost_inr.toLocaleString("en-IN")}
                  </p>
                </div>

                {/* 2. Route & Logistics Cost to Nearest Warehouse */}
                <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-200">2. Route & Logistics Cost</p>
                    <p className="text-[11px] text-cyan-400">
                      Nearest Hub: {offer.nearest_warehouse}
                    </p>
                  </div>
                  <p className="font-bold text-cyan-300 tabular-nums text-sm">
                    ₹{offer.route_cost_inr.toLocaleString("en-IN")}
                  </p>
                </div>

                {/* 3. 1% Government Profit Component */}
                <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-200">3. Government Profit Component</p>
                    <p className="text-[11px] text-emerald-400">
                      Fixed statutory 1% statutory marketplace margin
                    </p>
                  </div>
                  <p className="font-bold text-emerald-300 tabular-nums text-sm">
                    ₹{offer.gov_profit_inr.toLocaleString("en-IN")}
                  </p>
                </div>

                {/* 4. Final Total Offer */}
                <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/30 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase font-bold text-indigo-300">Final Offer Price</p>
                    <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
                      ₹{offer.final_total_price_inr.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-lg bg-indigo-600/30 border border-indigo-500/50 px-3 py-1 text-sm font-bold text-indigo-200">
                      ₹{offer.final_offer_price_per_kg.toFixed(2)} / kg
                    </span>
                    <p className="text-[10px] text-slate-400 mt-1">All-inclusive landed price</p>
                  </div>
                </div>
              </div>

              {/* AI Guidance Detail Footnote */}
              {offer.ai_guidance_details?.ai_guidance?.reason && (
                <p className="text-[11px] text-slate-400 italic bg-[#0c1222] p-2.5 rounded-lg border border-slate-800 leading-relaxed">
                  💡 <strong>AI Guidance Note:</strong> {offer.ai_guidance_details.ai_guidance.reason}
                </p>
              )}

              {/* Step 3: Decision Buttons (Accept or Reject ONLY) */}
              {createdReq ? (
                <div className="pt-2 border-t border-slate-800 space-y-3">
                  <p className="text-xs text-center text-slate-300 font-semibold">
                    You have two decisions for this calculated offer:
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleRejectOffer}
                      disabled={submitting}
                      className="rounded-xl border border-rose-500/50 bg-rose-950/40 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-900/40 transition text-center"
                    >
                      ✕ REJECT
                    </button>
                    <button
                      type="button"
                      onClick={handleAcceptOffer}
                      disabled={submitting}
                      className="rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 transition text-center shadow-lg shadow-emerald-600/30"
                    >
                      ✓ ACCEPT OFFER
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center pt-1 text-[11px] text-slate-400">
                  Click "Generate Transparent Offer" to lock and review this requirement.
                </div>
              )}
            </div>
          ) : (
            <div className="card p-10 text-center text-slate-500 bg-[#101728] border-slate-800 border-dashed">
              <p className="text-xs">
                Select your required vegetable commodity and quantity to view the real-time pricing breakdown.
              </p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
