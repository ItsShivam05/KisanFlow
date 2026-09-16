"use client";

import React, { useState, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { aiApiRequest } from "@/lib/api";

type CropAllocation = {
  crop: string;
  display_name?: string;
  acres: number;
  fraction_pct: number;
  expected_yield_kg: number;
  expected_revenue: number;
  production_cost: number;
  expected_net_return: number;
  expected_return_min?: number;
  expected_return_max?: number;
  demand_status?: string;
  price_outlook?: string;
  wastage_risk?: string;
  explanation?: string;
  risk_level: string;
};

type CropPlanResponse = {
  region: string;
  season: string;
  land_area_acres: number;
  water_source?: string;
  budget_range?: string;
  farmer_summary_explanation?: string;
  top_crop: {
    crop: string;
    display_name: string;
    category: string;
    expected_yield_kg_per_acre: number;
    total_yield_kg: number;
    predicted_price: number;
    expected_revenue: number;
    production_cost: number;
    transport_cost: number;
    expected_wastage_cost: number;
    expected_net_return: number;
    expected_return_min?: number;
    expected_return_max?: number;
    demand_status?: string;
    price_outlook?: string;
    wastage_risk?: string;
    explanation?: string;
    shelf_life_days: number;
  };
  diversification_plan: {
    total_acres: number;
    is_diversified: boolean;
    strategy: string;
    allocations: CropAllocation[];
    portfolio_net_return: number;
    rationale: string;
  };
  recommendations: Array<{
    crop: string;
    display_name: string;
    expected_net_return: number;
    expected_return_min?: number;
    expected_return_max?: number;
    demand_status?: string;
    price_outlook?: string;
    wastage_risk?: string;
    explanation?: string;
  }>;
};

const REGIONS = [
  { id: "Ranchi", name: "Ranchi" },
  { id: "Hazaribagh", name: "Hazaribagh" },
  { id: "Dhanbad", name: "Dhanbad" },
  { id: "Jamshedpur", name: "Jamshedpur" },
  { id: "Bokaro", name: "Bokaro" },
];

const WATER_OPTIONS = [
  {
    id: "own_borewell",
    title: "I have my own borewell/tubewell",
    desc: "Reliable, regular water supply",
    icon: "🚰",
  },
  {
    id: "canal",
    title: "Canal water is available",
    desc: "Good seasonal irrigation flow",
    icon: "🌊",
  },
  {
    id: "sometimes",
    title: "Water is available sometimes",
    desc: "Intermittent / rain-dependent",
    icon: "🌦️",
  },
  {
    id: "difficult",
    title: "Water is difficult to arrange",
    desc: "Dryland / scarce water source",
    icon: "⚠️",
  },
];

const BUDGET_OPTIONS = [
  { id: "below_25k", label: "Below ₹25,000", maxNum: 25000 },
  { id: "25k_50k", label: "₹25,000 – ₹50,000", maxNum: 50000 },
  { id: "50k_100k", label: "₹50,000 – ₹1,00,000", maxNum: 100000 },
  { id: "above_100k", label: "Above ₹1,00,000", maxNum: 200000 },
];

const SEASONS = [
  { id: "Rabi", label: "Rabi (Winter)", desc: "Oct – Mar • Wheat, Tomato, Potato, Mustard" },
  { id: "Kharif", label: "Kharif (Monsoon)", desc: "Jun – Oct • Rice, Maize, Vegetables" },
  { id: "Zaid", label: "Zaid (Summer)", desc: "Mar – Jun • Melons, Cucumber, Leafy Greens" },
];

const CROP_ICONS: Record<string, string> = {
  Tomato: "🍅",
  Onion: "🧅",
  Potato: "🥔",
  Cauliflower: "🥦",
  "Green Chilli": "🌶️",
  Cabbage: "🥬",
  Brinjal: "🍆",
  Okra: "🫛",
};

export default function CropPlanningPage() {
  // 5 Simple Farmer Questions (No technical inputs)
  const [region, setRegion] = useState("Ranchi");
  const [landAcres, setLandAcres] = useState<number>(2);
  const [customAcresInput, setCustomAcresInput] = useState("2");
  const [waterSource, setWaterSource] = useState("own_borewell");
  const [budgetRange, setBudgetRange] = useState("50k_100k");
  const [season, setSeason] = useState("Rabi");

  // Output states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<CropPlanResponse | null>(null);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  // Auto-fetch initial plan on mount
  useEffect(() => {
    handleGetPlan();
  }, []);

  const handleLandSelect = (acres: number) => {
    setLandAcres(acres);
    setCustomAcresInput(String(acres));
  };

  const handleCustomLandChange = (val: string) => {
    setCustomAcresInput(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) {
      setLandAcres(num);
    }
  };

  const handleGetPlan = async () => {
    setLoading(true);
    setError(null);

    try {
      const payload = {
        region,
        land_area_acres: landAcres > 0 ? landAcres : 2.0,
        season,
        water_source: waterSource,
        budget_range: budgetRange,
        // System internally calculates irrigation & budget limits
        irrigation: waterSource === "own_borewell" || waterSource === "canal",
      };

      const res = await aiApiRequest<CropPlanResponse>("/crop-recommendation", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setPlan(res);
    } catch (err: any) {
      console.error("Crop planning failed:", err);
      setError(err.message || "Failed to generate your crop plan. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatINR = (num: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(num);

  const getBadgeColor = (val: string = "") => {
    const lower = val.toLowerCase();
    if (lower.includes("strong") || lower.includes("favorable") || lower.includes("low")) {
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
    }
    if (lower.includes("moderate") || lower.includes("medium") || lower.includes("stable")) {
      return "bg-amber-100 text-amber-900 border-amber-300";
    }
    return "bg-rose-100 text-rose-900 border-rose-300";
  };

  return (
    <AppShell backHref="/dashboard" backLabel="Dashboard">
      <div className="mx-auto max-w-5xl pb-16 pt-4 text-stone-900 space-y-8">
        {/* Page Header */}
        <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-700 text-2xl text-white shadow-sm">
              🌱
            </span>
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-emerald-800">
                KisanFlow Crop Planning
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
                What Should I Grow?
              </h1>
            </div>
          </div>
          <p className="mt-3 text-sm text-stone-600 max-w-2xl leading-relaxed">
            Answer 5 simple questions about your farm. KisanFlow evaluates local mandi demand,
            expected market prices, production costs, and perishability to suggest the best crops for you.
          </p>

          <div className="mt-4 flex items-center gap-2 text-xs text-stone-500 border-t border-stone-100 pt-3">
            <span>ℹ️</span>
            <span>
              <strong>Note:</strong> All projections are suggested estimates based on current market trends.
              Not a guarantee of harvest or income.
            </span>
          </div>
        </div>

        {/* 5 SIMPLE FARMER QUESTIONS FORM */}
        <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <h2 className="text-lg font-black text-stone-900 flex items-center gap-2">
            <span>📝</span>
            <span>Tell Us About Your Farm</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Question 1: Location */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                1. 📍 Your Area / District
              </label>
              <div className="grid grid-cols-3 gap-2">
                {REGIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRegion(r.id)}
                    className={`rounded-xl border py-2.5 px-3 text-xs font-bold transition ${
                      region === r.id
                        ? "border-emerald-700 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-700/20"
                        : "border-stone-200 bg-stone-50/70 text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-stone-400">
                Nearest mandi distance is calculated automatically.
              </p>
            </div>

            {/* Question 2: Land size */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                2. 🌾 Your Land Size (Acres)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {[1, 2, 3, 5].map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => handleLandSelect(a)}
                    className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${
                      landAcres === a && customAcresInput === String(a)
                        ? "border-emerald-700 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-700/20"
                        : "border-stone-200 bg-stone-50/70 text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    {a} {a === 1 ? "Acre" : "Acres"}
                  </button>
                ))}

                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-xs font-semibold text-stone-500">Custom:</span>
                  <input
                    type="number"
                    step="0.25"
                    min="0.25"
                    max="50"
                    value={customAcresInput}
                    onChange={(e) => handleCustomLandChange(e.target.value)}
                    className="w-20 rounded-xl border border-stone-200 bg-stone-50/50 px-2.5 py-1.5 text-xs font-bold text-stone-900 text-center focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                  <span className="text-xs font-bold text-stone-600">acres</span>
                </div>
              </div>
            </div>
          </div>

          {/* Question 3: Water arrangement */}
          <div className="space-y-2 pt-2 border-t border-stone-100">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
              3. 💧 How do you get water for your farm?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {WATER_OPTIONS.map((w) => (
                <div
                  key={w.id}
                  onClick={() => setWaterSource(w.id)}
                  className={`cursor-pointer rounded-2xl border p-3.5 transition flex items-start gap-3 ${
                    waterSource === w.id
                      ? "border-emerald-700 bg-emerald-50/80 ring-2 ring-emerald-700/20"
                      : "border-stone-200 bg-stone-50/60 hover:bg-stone-100"
                  }`}
                >
                  <span className="text-2xl mt-0.5">{w.icon}</span>
                  <div>
                    <div className="text-xs font-bold text-stone-900">{w.title}</div>
                    <div className="text-[11px] text-stone-500 mt-0.5">{w.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Question 4: Approximate budget & Question 5: Season */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-stone-100">
            {/* Question 4: Budget */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                4. 💰 Approximate Budget for Seeds & Inputs
              </label>
              <div className="grid grid-cols-2 gap-2">
                {BUDGET_OPTIONS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBudgetRange(b.id)}
                    className={`rounded-xl border py-2.5 px-3 text-xs font-bold transition text-left ${
                      budgetRange === b.id
                        ? "border-emerald-700 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-700/20"
                        : "border-stone-200 bg-stone-50/70 text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Question 5: Growing season */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                5. 📅 Growing Season
              </label>
              <div className="space-y-2">
                {SEASONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSeason(s.id)}
                    className={`w-full rounded-xl border p-2.5 text-xs font-bold transition text-left flex items-center justify-between ${
                      season === s.id
                        ? "border-emerald-700 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-700/20"
                        : "border-stone-200 bg-stone-50/70 text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    <span>{s.label}</span>
                    <span className="text-[10px] font-normal text-stone-500">{s.desc.split("•")[1] || ""}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleGetPlan}
              disabled={loading}
              className="w-full rounded-2xl bg-emerald-700 py-4 text-sm font-black text-white hover:bg-emerald-800 transition shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                  <span>Calculating Best Crop Plan...</span>
                </>
              ) : (
                <>
                  <span>🌱</span>
                  <span>Get My Crop Plan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-bold text-red-800 shadow-sm flex items-center gap-2">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* CROP PLAN RESULTS */}
        {plan && (
          <div className="space-y-6 animate-fade-in">
            {/* Main Result Card */}
            <div className="rounded-3xl border-2 border-emerald-600 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Suggested Agricultural Plan • {plan.region} • {plan.season}
                  </span>
                  <h2 className="text-2xl font-black text-stone-900 mt-0.5">
                    YOUR CROP PLAN
                  </h2>
                </div>
                <div className="rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-black text-emerald-900 border border-emerald-300">
                  {landAcres} {landAcres === 1 ? "Acre" : "Acres"} Total
                </div>
              </div>

              {/* Primary Top Recommendation */}
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-4xl">
                      {CROP_ICONS[plan.top_crop.crop] || "🌾"}
                    </span>
                    <div>
                      <h3 className="text-2xl font-black text-stone-900">
                        {plan.top_crop.display_name}
                      </h3>
                      <p className="text-xs font-extrabold text-emerald-800">
                        Recommended area:{" "}
                        {plan.diversification_plan?.allocations?.[0]?.acres || (landAcres > 1 ? (landAcres * 0.5).toFixed(1) : landAcres)}{" "}
                        acre
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                      Expected Net Return:
                    </span>
                    <div className="text-xl sm:text-2xl font-black text-emerald-900">
                      {formatINR(plan.top_crop.expected_return_min || plan.top_crop.expected_net_return * 0.88)} –{" "}
                      {formatINR(plan.top_crop.expected_return_max || plan.top_crop.expected_net_return * 1.12)}
                    </div>
                    <p className="text-[11px] text-stone-500">
                      After seeds, transport & expected spoilage
                    </p>
                  </div>
                </div>

                {/* 3 Status Indicators */}
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-stone-200 bg-white p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-stone-500">
                      Market Demand
                    </div>
                    <div className="mt-1 flex items-center justify-center gap-1.5 text-xs font-black text-stone-900">
                      <span>🟢</span>
                      <span>{plan.top_crop.demand_status || "Strong"}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-stone-200 bg-white p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-stone-500">
                      Price Outlook
                    </div>
                    <div className="mt-1 flex items-center justify-center gap-1.5 text-xs font-black text-stone-900">
                      <span>🟢</span>
                      <span>{plan.top_crop.price_outlook || "Favorable"}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-stone-200 bg-white p-3 text-center">
                    <div className="text-[10px] font-bold uppercase text-stone-500">
                      Wastage Risk
                    </div>
                    <div className="mt-1 flex items-center justify-center gap-1.5 text-xs font-black text-stone-900">
                      <span>{plan.top_crop.wastage_risk === "High" ? "🟠" : "🟢"}</span>
                      <span>{plan.top_crop.wastage_risk || "Medium"}</span>
                    </div>
                  </div>
                </div>

                {/* WHY THIS CROP? Explanation Card */}
                <div className="mt-5 rounded-xl border border-emerald-300 bg-white p-4">
                  <h4 className="text-xs font-black uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                    <span>💡</span>
                    <span>WHY?</span>
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-700">
                    &ldquo;
                    {plan.top_crop.explanation ||
                      `${plan.top_crop.display_name} is showing strong expected demand and favorable expected prices in ${plan.region}. However, perishability and price risks exist, so the system recommends allocating only part of your land to balance income and market risk.`}
                    &rdquo;
                  </p>
                </div>
              </div>

              {/* Other Possible Options / Portfolio Allocations */}
              {plan.diversification_plan?.allocations &&
                plan.diversification_plan.allocations.length > 1 && (
                  <div className="mt-6 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700">
                      Other Complementary Crop Options:
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {plan.diversification_plan.allocations.slice(1).map((alloc, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 transition hover:bg-stone-50"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <span className="text-2xl">
                                {CROP_ICONS[alloc.crop] || "🌾"}
                              </span>
                              <div>
                                <h4 className="text-sm font-black text-stone-900">
                                  {alloc.display_name || alloc.crop}
                                </h4>
                                <p className="text-[11px] font-bold text-stone-600">
                                  Recommended area: {alloc.acres} acre ({alloc.fraction_pct}%)
                                </p>
                              </div>
                            </div>

                            <span
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border ${getBadgeColor(
                                alloc.risk_level === "LOW" ? "low" : "medium"
                              )}`}
                            >
                              Risk: {alloc.risk_level}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center justify-between text-xs border-t border-stone-200/60 pt-2.5">
                            <span className="text-stone-500">Expected return:</span>
                            <span className="font-extrabold text-stone-900">
                              {formatINR(alloc.expected_return_min || alloc.expected_net_return * 0.88)} –{" "}
                              {formatINR(alloc.expected_return_max || alloc.expected_net_return * 1.12)}
                            </span>
                          </div>

                          {alloc.explanation && (
                            <p className="mt-2 text-[11px] text-stone-600 italic">
                              {alloc.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Collapsible Technical Details (For jurors & developers, hidden by default) */}
              <div className="mt-6 border-t border-stone-100 pt-4 text-xs">
                <button
                  type="button"
                  onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
                  className="font-bold text-stone-600 hover:text-emerald-800 transition flex items-center gap-1.5"
                >
                  <span>⚙️</span>
                  <span>
                    {showTechnicalDetails
                      ? "Hide Economic & Model Details ▲"
                      : "Show Economic & Model Details ▼"}
                  </span>
                </button>

                {showTechnicalDetails && (
                  <div className="mt-4 rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-3 font-mono text-[11px] text-stone-700">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="p-2 bg-white rounded border border-stone-200">
                        <span className="text-[10px] text-stone-500">Predicted Selling Price:</span>
                        <div className="font-black text-stone-900">
                          ₹{plan.top_crop.predicted_price.toFixed(1)}/kg
                        </div>
                      </div>
                      <div className="p-2 bg-white rounded border border-stone-200">
                        <span className="text-[10px] text-stone-500">Expected Total Yield:</span>
                        <div className="font-black text-stone-900">
                          {plan.top_crop.total_yield_kg.toLocaleString()} kg
                        </div>
                      </div>
                      <div className="p-2 bg-white rounded border border-stone-200">
                        <span className="text-[10px] text-stone-500">Production Cost:</span>
                        <div className="font-black text-stone-900">
                          {formatINR(plan.top_crop.production_cost)}
                        </div>
                      </div>
                      <div className="p-2 bg-white rounded border border-stone-200">
                        <span className="text-[10px] text-stone-500">Estimated Wastage Cost:</span>
                        <div className="font-black text-stone-900">
                          {formatINR(plan.top_crop.expected_wastage_cost)}
                        </div>
                      </div>
                    </div>
                    <p className="text-[10px] text-stone-500 italic">
                      Formula: Expected Net Return = Expected Yield × Expected Selling Price -
                      Production Cost - Transportation Cost - Holding Cost - Wastage Cost.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
