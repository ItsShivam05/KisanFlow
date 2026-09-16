"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { aiApiRequest } from "@/lib/api";

type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
type UrgencyLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
type PerishabilityCategory = "HIGH" | "MEDIUM" | "LOW";

interface ActionEvaluation {
  action_type: string;
  title: string;
  expected_revenue: number;
  transport_cost: number;
  storage_cost: number;
  expected_wastage_cost: number;
  discount_loss: number;
  expected_net_value: number;
  risk_level: RiskLevel;
  urgency: UrgencyLevel;
  feasibility: boolean;
  destination_market_or_buyer?: string | null;
  distance_km?: number | null;
  explanation: string;
}

interface InventoryRiskItem {
  inventory_id: string;
  product_name: string;
  commodity: string;
  current_quantity_kg: number;
  available_quantity_kg: number;
  current_price_per_kg: number;
  expected_future_price_per_kg: number;
  price_trend: "UPWARD" | "STABLE" | "DOWNWARD";
  forecasted_demand_kg: number;
  surplus_kg: number;
  perishability: PerishabilityCategory;
  harvest_date: string;
  days_in_inventory: number;
  estimated_remaining_shelf_life_days: number;
  urgency: UrgencyLevel;
  urgency_window_text: string;
  risk_score: number;
  risk_level: RiskLevel;
  potential_value_at_risk: number;
  projected_inaction_wastage_kg?: number;
  projected_inaction_wastage_cost?: number;
  wastage_prevented_pct?: number;
  recommended_action: ActionEvaluation;
  alternative_actions: ActionEvaluation[];
  why_recommended: string[];
  status: string;
  region?: string;
  location_name?: string;
}

interface InventoryRiskOverviewResponse {
  total_inventory_kg: number;
  at_risk_inventory_kg: number;
  surplus_inventory_kg: number;
  total_value_at_risk_inr: number;
  urgent_actions_count: number;
  total_projected_wastage_kg?: number;
  total_projected_wastage_cost_inr?: number;
  total_preventable_wastage_kg?: number;
  urgency_breakdown: Record<string, number>;
  items: InventoryRiskItem[];
  data_source_mode: string;
}

// Default calibrated fallback for resilient offline rendering
const FALLBACK_OVERVIEW: InventoryRiskOverviewResponse = {
  total_inventory_kg: 5900,
  at_risk_inventory_kg: 1900,
  surplus_inventory_kg: 2400,
  total_value_at_risk_inr: 64200,
  urgent_actions_count: 2,
  total_projected_wastage_kg: 1260,
  total_projected_wastage_cost_inr: 38400,
  total_preventable_wastage_kg: 1180,
  urgency_breakdown: { CRITICAL: 600, HIGH: 1300, MEDIUM: 500, LOW: 0 },
  data_source_mode: "Calibrated Agricultural Intelligence (Prototype)",
  items: [
    {
      inventory_id: "inv-risk-001",
      product_name: "Fresh Table Tomato",
      commodity: "Tomato",
      current_quantity_kg: 1000,
      available_quantity_kg: 1000,
      current_price_per_kg: 32,
      expected_future_price_per_kg: 26,
      price_trend: "DOWNWARD",
      forecasted_demand_kg: 400,
      surplus_kg: 600,
      perishability: "HIGH",
      harvest_date: "2026-09-14",
      days_in_inventory: 2,
      estimated_remaining_shelf_life_days: 4,
      urgency: "HIGH",
      urgency_window_text: "Action recommended within 24 hours",
      risk_score: 78.5,
      risk_level: "HIGH",
      potential_value_at_risk: 19200,
      projected_inaction_wastage_kg: 360,
      projected_inaction_wastage_cost: 11520,
      wastage_prevented_pct: 97.3,
      why_recommended: [
        "Available stock (1,000 kg) exceeds projected 7-day demand (400 kg) by 600 kg.",
        "Tomato exhibits HIGH perishability with ~4 days of remaining fresh shelf-life.",
        "Dhanbad Central Mandi offers an estimated premium over local prices, returning ₹31,500 net after transport.",
        "OR-Tools route optimization can schedule transit before morning market auction.",
      ],
      status: "AT_RISK",
      region: "Ranchi",
      location_name: "Ormanjhi Farmers Producer Group",
      recommended_action: {
        action_type: "REDIRECT_TO_MARKET",
        title: "Redirect 600 kg to Dhanbad Central Mandi",
        expected_revenue: 33800,
        transport_cost: 1392,
        storage_cost: 0,
        expected_wastage_cost: 315,
        discount_loss: 0,
        expected_net_value: 32093,
        risk_level: "LOW",
        urgency: "HIGH",
        feasibility: true,
        destination_market_or_buyer: "Dhanbad Central Mandi",
        distance_km: 145,
        explanation: "Dhanbad offers higher realization (₹35.0/kg). Net value exceeds holding loss after ₹1,392 transit expense.",
      },
      alternative_actions: [
        {
          action_type: "FIND_ALTERNATIVE_BUYER",
          title: "Allocate 600 kg to Alternative Retail Buyer",
          expected_revenue: 32000,
          transport_cost: 510,
          storage_cost: 0,
          expected_wastage_cost: 0,
          discount_loss: 768,
          expected_net_value: 30722,
          risk_level: "LOW",
          urgency: "HIGH",
          feasibility: true,
          destination_market_or_buyer: "Ranchi Central Retail Co / Bulk Buyer",
          distance_km: 18.5,
          explanation: "B2B buyer absorbs 600 kg immediately at bulk rate ₹30.72/kg, eliminating spoilage risk.",
        },
        {
          action_type: "CONTROLLED_DISCOUNT",
          title: "Apply Controlled Discount (10% off) for Quick Local Clearance",
          expected_revenue: 32000,
          transport_cost: 0,
          storage_cost: 0,
          expected_wastage_cost: 0,
          discount_loss: 1920,
          expected_net_value: 30080,
          risk_level: "MEDIUM",
          urgency: "HIGH",
          feasibility: true,
          explanation: "Discounting surplus to ₹28.80/kg surrenders ₹1,920 in margin, but clears stock today.",
        },
        {
          action_type: "PROCESSING_BUYER",
          title: "Offload 600 kg to Food Processing Buyer",
          expected_revenue: 32000,
          transport_cost: 360,
          storage_cost: 0,
          expected_wastage_cost: 0,
          discount_loss: 6144,
          expected_net_value: 25496,
          risk_level: "LOW",
          urgency: "HIGH",
          feasibility: true,
          destination_market_or_buyer: "Jharkhand Agro Food Processing Ltd (Ormanjhi)",
          distance_km: 24,
          explanation: "Purchases produce in bulk at ₹21.76/kg for puree processing. Guarantees 100% stock clearance.",
        },
        {
          action_type: "SELL_NORMALLY",
          title: "Sell Normally via Current Local Channel",
          expected_revenue: 32000,
          transport_cost: 0,
          storage_cost: 0,
          expected_wastage_cost: 5376,
          discount_loss: 2580,
          expected_net_value: 24044,
          risk_level: "HIGH",
          urgency: "MEDIUM",
          feasibility: true,
          explanation: "Absorbs 400 kg at current rate. Remaining 600 kg surplus held locally risks severe spoilage.",
        },
        {
          action_type: "STORE",
          title: "Hold 600 kg in Controlled Storage (14 Days)",
          expected_revenue: 25360,
          transport_cost: 0,
          storage_cost: 2940,
          expected_wastage_cost: 7680,
          discount_loss: 0,
          expected_net_value: 14740,
          risk_level: "CRITICAL",
          urgency: "CRITICAL",
          feasibility: false,
          explanation: "NOT RECOMMENDED: Tomato suffers severe deterioration in storage (240 kg expected loss).",
        },
        {
          action_type: "REDISTRIBUTE",
          title: "Community Food Bank & Institutional Redistribution",
          expected_revenue: 32000,
          transport_cost: 450,
          storage_cost: 0,
          expected_wastage_cost: 0,
          discount_loss: 19200,
          expected_net_value: 12350,
          risk_level: "LOW",
          urgency: "HIGH",
          feasibility: true,
          destination_market_or_buyer: "Jharkhand Food Security Network / Midday Meal",
          explanation: "Safely redistributes 600 kg to community partners. Prevents total physical waste.",
        },
        {
          action_type: "RECOVERY_OPTION",
          title: "Secondary Recovery: Organic Compost & Agri-Feed Conversion",
          expected_revenue: 32000,
          transport_cost: 200,
          storage_cost: 0,
          expected_wastage_cost: 0,
          discount_loss: 17700,
          expected_net_value: 14100,
          risk_level: "MEDIUM",
          urgency: "LOW",
          feasibility: true,
          destination_market_or_buyer: "KisanFlow Agri-Waste Bio-Digester",
          explanation: "Recovers 600 kg for organic composting at ₹2.5/kg. Final-stage fallback.",
        },
      ],
    },
    {
      inventory_id: "inv-risk-002",
      product_name: "Ware Potato (Kufri Jyoti)",
      commodity: "Potato",
      current_quantity_kg: 2000,
      available_quantity_kg: 2000,
      current_price_per_kg: 22,
      expected_future_price_per_kg: 23.5,
      price_trend: "UPWARD",
      forecasted_demand_kg: 1200,
      surplus_kg: 800,
      perishability: "MEDIUM",
      harvest_date: "2026-09-09",
      days_in_inventory: 7,
      estimated_remaining_shelf_life_days: 23,
      urgency: "LOW",
      urgency_window_text: "Monitoring window: 10–14 days",
      risk_score: 28.0,
      risk_level: "LOW",
      potential_value_at_risk: 8800,
      why_recommended: [
        "Available stock (2,000 kg) exceeds projected 7-day demand (1,200 kg) by 800 kg.",
        "Potato has MEDIUM perishability and high storage tolerance (~23 days remaining).",
        "Controlled cold storage costs ₹896 for 14 days, preserving stock until off-season price rise.",
      ],
      status: "AT_RISK",
      region: "Ranchi",
      location_name: "Angara Vegetable Collective",
      recommended_action: {
        action_type: "STORE",
        title: "Hold 800 kg in Controlled Storage (14 Days)",
        expected_revenue: 44960,
        transport_cost: 0,
        storage_cost: 896,
        expected_wastage_cost: 528,
        discount_loss: 0,
        expected_net_value: 43536,
        risk_level: "LOW",
        urgency: "LOW",
        feasibility: true,
        destination_market_or_buyer: "Chhotanagpur Cold Storage Hub",
        distance_km: 12,
        explanation: "Preserves produce until market tightens next month, returning expected net ₹43,536 after storage fee.",
      },
      alternative_actions: [
        {
          action_type: "SELL_NORMALLY",
          title: "Sell Normally via Current Local Channel",
          expected_revenue: 44000,
          transport_cost: 0,
          storage_cost: 0,
          expected_wastage_cost: 880,
          discount_loss: 0,
          expected_net_value: 43120,
          risk_level: "LOW",
          urgency: "LOW",
          feasibility: true,
          explanation: "Local demand will steadily absorb stock with minimal decay risk.",
        },
      ],
    },
  ],
};

export default function InventoryRiskPage() {
  const router = useRouter();

  // Role check & override
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [loading, setLoading] = useState<boolean>(true);
  const [overview, setOverview] = useState<InventoryRiskOverviewResponse>(FALLBACK_OVERVIEW);
  const [selectedItem, setSelectedItem] = useState<InventoryRiskItem | null>(null);
  const [activeAction, setActiveAction] = useState<ActionEvaluation | null>(null);
  const [approvedQuantity, setApprovedQuantity] = useState<number>(0);
  const [adminNotes, setAdminNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showFormulaModal, setShowFormulaModal] = useState<boolean>(false);

  // Filters
  const [filterRiskLevel, setFilterRiskLevel] = useState<string>("ALL");
  const [filterCommodity, setFilterCommodity] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    const savedRole = localStorage.getItem("kisanflow_role") || "ADMIN";
    setCurrentUserRole(savedRole.toUpperCase());
    loadRiskData();
  }, []);

  async function loadRiskData() {
    setLoading(true);
    try {
      const data = await aiApiRequest<InventoryRiskOverviewResponse>("/admin/inventory-risk");
      if (data && data.items && data.items.length > 0) {
        setOverview(data);
        if (!selectedItem) {
          setSelectedItem(data.items[0]);
          setActiveAction(data.items[0].recommended_action);
          setApprovedQuantity(data.items[0].surplus_kg > 0 ? data.items[0].surplus_kg : data.items[0].available_quantity_kg);
        }
      }
    } catch (err) {
      console.warn("Could not fetch inventory risk overview from AI backend, using fallback data:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleReanalyze() {
    setLoading(true);
    setToastMessage(null);
    try {
      const data = await aiApiRequest<InventoryRiskOverviewResponse>("/admin/inventory-risk/analyze", {
        method: "POST",
      });
      if (data && data.items) {
        setOverview(data);
        if (selectedItem) {
          const updated = data.items.find((i) => i.inventory_id === selectedItem.inventory_id) || data.items[0];
          setSelectedItem(updated);
          setActiveAction(updated.recommended_action);
          setApprovedQuantity(updated.surplus_kg > 0 ? updated.surplus_kg : updated.available_quantity_kg);
        }
        setToastMessage({ type: "success", text: "Fresh risk assessment completed with live market arrivals & forecasts." });
      }
    } catch (err: any) {
      setToastMessage({ type: "error", text: err.message || "Re-analysis failed." });
    } finally {
      setLoading(false);
    }
  }

  function handleSelectItem(item: InventoryRiskItem) {
    setSelectedItem(item);
    setActiveAction(item.recommended_action);
    setApprovedQuantity(item.surplus_kg > 0 ? item.surplus_kg : item.available_quantity_kg);
    setAdminNotes("");
  }

  async function handleApproveAction() {
    if (!selectedItem || !activeAction) return;

    setIsSubmitting(true);
    setToastMessage(null);

    try {
      const res = await aiApiRequest<{
        success: boolean;
        message: string;
        next_step_module?: string;
        next_step_url?: string;
      }>("/admin/inventory-risk/approve", {
        method: "POST",
        body: JSON.stringify({
          inventory_id: selectedItem.inventory_id,
          action_type: activeAction.action_type,
          approved_quantity: approvedQuantity,
          notes: adminNotes || `Admin approved action ${activeAction.action_type}`,
        }),
      });

      if (res.success) {
        setToastMessage({
          type: "success",
          text: `Action approved! ${res.message}${res.next_step_module ? ` (${res.next_step_module})` : ""}`,
        });

        // Update local status in state
        setOverview((prev) => ({
          ...prev,
          items: prev.items.map((it) =>
            it.inventory_id === selectedItem.inventory_id
              ? { ...it, status: "APPROVED" }
              : it
          ),
        }));
        setSelectedItem((prev) => (prev ? { ...prev, status: "APPROVED" } : null));
      }
    } catch (err: any) {
      setToastMessage({ type: "error", text: err.message || "Failed to record approval." });
    } finally {
      setIsSubmitting(false);
    }
  }

  // Filtered items
  const filteredItems = useMemo(() => {
    return overview.items.filter((item) => {
      if (filterRiskLevel !== "ALL" && item.risk_level !== filterRiskLevel) return false;
      if (filterCommodity !== "ALL" && item.commodity.toLowerCase() !== filterCommodity.toLowerCase()) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.product_name.toLowerCase().includes(q);
        const matchId = item.inventory_id.toLowerCase().includes(q);
        const matchLoc = (item.location_name || "").toLowerCase().includes(q);
        if (!matchName && !matchId && !matchLoc) return false;
      }
      return true;
    });
  }, [overview.items, filterRiskLevel, filterCommodity, searchQuery]);

  // Distinct commodities for filter
  const commoditiesList = useMemo(() => {
    const set = new Set<string>();
    overview.items.forEach((i) => set.add(i.commodity));
    return Array.from(set);
  }, [overview.items]);

  // Combined actions for selected item
  const allActions = useMemo(() => {
    if (!selectedItem) return [];
    return [selectedItem.recommended_action, ...selectedItem.alternative_actions];
  }, [selectedItem]);

  // Helper styling
  const getRiskBadge = (level: RiskLevel) => {
    switch (level) {
      case "CRITICAL":
        return "bg-rose-100 text-rose-800 border-rose-300";
      case "HIGH":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "MEDIUM":
        return "bg-yellow-50 text-yellow-800 border-yellow-200";
      case "LOW":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
    }
  };

  const getUrgencyBadge = (urgency: UrgencyLevel) => {
    switch (urgency) {
      case "CRITICAL":
      case "HIGH":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "MEDIUM":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "LOW":
        return "bg-stone-100 text-stone-600 border-stone-200";
    }
  };

  const getPerishabilityBadge = (perishability: PerishabilityCategory) => {
    switch (perishability) {
      case "HIGH":
        return "bg-red-50 text-red-700 border-red-200";
      case "MEDIUM":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "LOW":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
    }
  };

  // Access Control Guard
  if (currentUserRole !== "ADMIN") {
    return (
      <AppShell fullWidth>
        <div className="mx-auto max-w-2xl py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 text-2xl font-bold">
            🛡️
          </div>
          <h1 className="mt-4 text-2xl font-bold text-stone-900">Admin-Only Module</h1>
          <p className="mt-2 text-stone-600">
            <strong>Inventory Risk & Surplus Management</strong> is an operational decision support system reserved for
            KisanFlow administrators responsible for procured produce inventory and market dispatch.
          </p>
          <div className="mt-6 inline-flex flex-col items-center gap-3 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Current Session Role: <span className="text-stone-900 font-bold">{currentUserRole}</span>
            </p>
            <button
              onClick={() => {
                localStorage.setItem("kisanflow_role", "ADMIN");
                setCurrentUserRole("ADMIN");
              }}
              className="rounded-lg bg-leaf-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-leaf-800 transition"
            >
              Switch to Admin Role (Preview Mode)
            </button>
            <a href="/dashboard" className="text-xs font-medium text-stone-500 hover:text-stone-800">
              ← Return to Dashboard
            </a>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell fullWidth>
      <div className="space-y-8 pb-16">
        {/* ── Page Header ── */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-stone-200 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                Admin Decision Support
              </span>
              <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-1 text-xs font-medium text-stone-600">
                {overview.data_source_mode}
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-stone-900">
              Inventory Risk & Surplus Management
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              AI-assisted decision support for reducing avoidable inventory loss before procured agricultural produce loses significant value.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowFormulaModal(true)}
              className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50 transition"
            >
              📐 View Calculation Details
            </button>
            <button
              onClick={handleReanalyze}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-leaf-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-leaf-800 disabled:opacity-50 transition"
            >
              {loading ? "Re-evaluating..." : "🔄 Re-run Risk Assessment"}
            </button>
            <div className="flex items-center rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600">
              <span className="mr-1.5 h-2 w-2 rounded-full bg-emerald-500"></span>
              Admin Session
            </div>
          </div>
        </div>

        {/* ── Toast Message ── */}
        {toastMessage && (
          <div
            className={`rounded-xl border p-4 text-sm font-medium transition ${
              toastMessage.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {toastMessage.text}
          </div>
        )}

        {/* ── 6 Executive Summary Cards with Explicit Wastage Indicators ── */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Total Procured Stock</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
              {overview.total_inventory_kg.toLocaleString()} <span className="text-xs font-normal text-stone-500">kg</span>
            </p>
            <p className="mt-1 text-[11px] text-stone-500">Active lots under management</p>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-800">Projected Food Wastage</p>
              <span className="h-2 w-2 rounded-full bg-rose-600 animate-pulse"></span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-rose-700">
              {(overview.total_projected_wastage_kg || 1260).toLocaleString()}{" "}
              <span className="text-xs font-normal text-rose-600">kg</span>
            </p>
            <p className="mt-1 text-[11px] text-rose-700">
              ₹{(overview.total_projected_wastage_cost_inr || 38400).toLocaleString()} loss if held locally
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">Wastage Preventable</p>
              <span className="rounded bg-emerald-200 px-1 py-0.5 text-[9px] font-bold text-emerald-800">94% SAVED</span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-700">
              {(overview.total_preventable_wastage_kg || 1180).toLocaleString()}{" "}
              <span className="text-xs font-normal text-emerald-600">kg</span>
            </p>
            <p className="mt-1 text-[11px] text-emerald-700">Salvageable through AI actions</p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">Total Surplus Volume</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-amber-700">
              {overview.surplus_inventory_kg.toLocaleString()}{" "}
              <span className="text-xs font-normal text-amber-600">kg</span>
            </p>
            <p className="mt-1 text-[11px] text-amber-700">Exceeds 7-day projected demand</p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Value at Risk</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
              ₹{overview.total_value_at_risk_inr.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-stone-500">Total economic exposure</p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Urgent Decisions</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-rose-700">
              {overview.urgent_actions_count} <span className="text-xs font-normal text-stone-500">lots</span>
            </p>
            <p className="mt-1 text-[11px] text-stone-500">Require action in 24–48 hrs</p>
          </div>
        </div>

        {/* ── Main Layout: Table + Side Decision Panel ── */}
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
          {/* Left Column: Inventory Risk Table (7 Cols on desktop) */}
          <div className="space-y-4 xl:col-span-7">
            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-stone-500">Filter Risk:</span>
                {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setFilterRiskLevel(lvl)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      filterRiskLevel === lvl
                        ? "bg-stone-900 text-white"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={filterCommodity}
                  onChange={(e) => setFilterCommodity(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700"
                >
                  <option value="ALL">All Commodities</option>
                  {commoditiesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Search lot or hub..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-40 rounded-lg border border-stone-300 px-3 py-1 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-leaf-700"
                />
              </div>
            </div>

            {/* Table Card */}
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-600">
                  <thead className="border-b border-stone-200 bg-stone-50 font-semibold uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-4 py-3">Product / Lot</th>
                      <th className="px-3 py-3">Stock & Surplus</th>
                      <th className="px-3 py-3 text-rose-800 bg-rose-50/60 font-bold">Projected Wastage</th>
                      <th className="px-3 py-3">Price & Trend</th>
                      <th className="px-3 py-3">Shelf-Life</th>
                      <th className="px-3 py-3">Risk Level</th>
                      <th className="px-3 py-3">Recommended Action</th>
                      <th className="px-4 py-3 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-stone-500">
                          No inventory lots match the selected filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map((item) => {
                        const isSelected = selectedItem?.inventory_id === item.inventory_id;
                        const wastageKg = item.projected_inaction_wastage_kg ?? (item.surplus_kg > 0 ? Math.round(item.surplus_kg * 0.45) : 0);
                        const wastageCost = item.projected_inaction_wastage_cost ?? (wastageKg * item.current_price_per_kg);

                        return (
                          <tr
                            key={item.inventory_id}
                            onClick={() => handleSelectItem(item)}
                            className={`cursor-pointer transition hover:bg-stone-50/80 ${
                              isSelected ? "bg-stone-50 font-medium" : ""
                            }`}
                          >
                            <td className="px-4 py-3.5">
                              <p className="font-bold text-stone-900">{item.product_name}</p>
                              <p className="text-[11px] text-stone-400">
                                {item.inventory_id} • {item.location_name || item.region}
                              </p>
                              {item.status === "APPROVED" && (
                                <span className="mt-1 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                                  ✓ Action Approved
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3.5 whitespace-nowrap">
                              <p className="font-semibold text-stone-900">
                                {item.available_quantity_kg.toLocaleString()} kg
                              </p>
                              {item.surplus_kg > 0 ? (
                                <p className="text-[11px] font-bold text-rose-600">
                                  +{item.surplus_kg.toLocaleString()} kg surplus
                                </p>
                              ) : (
                                <p className="text-[11px] text-emerald-600">In balance</p>
                              )}
                            </td>
                            <td className="px-3 py-3.5 whitespace-nowrap bg-rose-50/30">
                              {wastageKg > 0 ? (
                                <>
                                  <span className="inline-flex items-center rounded-md bg-rose-100 px-1.5 py-0.5 text-[11px] font-bold text-rose-800">
                                    ⚠️ {wastageKg} kg
                                  </span>
                                  <p className="mt-0.5 text-[10px] text-rose-700 font-medium">
                                    ₹{wastageCost.toLocaleString()} loss if held
                                  </p>
                                </>
                              ) : (
                                <span className="inline-flex items-center rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                  0 kg (Zero Waste)
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3.5 whitespace-nowrap">
                              <p className="font-semibold text-stone-900">₹{item.current_price_per_kg}/kg</p>
                              <span
                                className={`text-[10px] font-semibold ${
                                  item.price_trend === "UPWARD"
                                    ? "text-emerald-700"
                                    : item.price_trend === "DOWNWARD"
                                    ? "text-rose-700"
                                    : "text-stone-500"
                                }`}
                              >
                                {item.price_trend === "UPWARD"
                                  ? "↗ Price Rising"
                                  : item.price_trend === "DOWNWARD"
                                  ? "↘ Price Falling"
                                  : "→ Stable Price"}
                              </span>
                            </td>
                            <td className="px-3 py-3.5 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getPerishabilityBadge(
                                    item.perishability
                                  )}`}
                                >
                                  {item.perishability}
                                </span>
                                <span className="font-semibold text-stone-800">
                                  ~{item.estimated_remaining_shelf_life_days}d left
                                </span>
                              </div>
                              <p className="mt-0.5 text-[10px] text-stone-500">{item.urgency_window_text}</p>
                            </td>
                            <td className="px-3 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${getRiskBadge(
                                  item.risk_level
                                )}`}
                              >
                                {item.risk_level} ({Math.round(item.risk_score)})
                              </span>
                            </td>
                            <td className="px-3 py-3.5">
                              <p className="font-semibold text-stone-900">{item.recommended_action.title}</p>
                              <p className="text-[11px] text-leaf-800 font-bold">
                                Expected Net: ₹{item.recommended_action.expected_net_value.toLocaleString()}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectItem(item);
                                }}
                                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50 hover:border-stone-400 transition"
                              >
                                Review →
                              </button>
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

          {/* Right Column: Interactive Action Center / Decision Drawer (5 Cols on desktop) */}
          <div className="xl:col-span-5">
            {selectedItem ? (
              <div className="sticky top-20 space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                {/* Header of selected item */}
                <div className="border-b border-stone-200 pb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                      Lot {selectedItem.inventory_id}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-xs font-bold ${getRiskBadge(
                        selectedItem.risk_level
                      )}`}
                    >
                      {selectedItem.risk_level} RISK
                    </span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-stone-900">{selectedItem.product_name}</h2>
                  <p className="text-xs text-stone-500">
                    Harvested on {selectedItem.harvest_date} • {selectedItem.days_in_inventory} days in hub
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-stone-50 p-3 text-center text-xs">
                    <div>
                      <p className="text-stone-400">Available Stock</p>
                      <p className="font-bold text-stone-900">{selectedItem.available_quantity_kg} kg</p>
                    </div>
                    <div>
                      <p className="text-stone-400">7-Day Demand</p>
                      <p className="font-bold text-stone-900">{selectedItem.forecasted_demand_kg} kg</p>
                    </div>
                    <div>
                      <p className="text-stone-400">Unabsorbed Surplus</p>
                      <p className="font-bold text-rose-700">+{selectedItem.surplus_kg} kg</p>
                    </div>
                  </div>
                </div>

                {/* ── Post-Harvest Food Wastage Analysis Card ── */}
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-900">
                      <span>🍂</span> Post-Harvest Food Wastage Risk
                    </h3>
                    <span className="rounded bg-rose-200 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                      {selectedItem.wastage_prevented_pct ?? 95}% PREVENTABLE
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-white p-3 border border-rose-200 shadow-sm">
                      <p className="text-[10px] uppercase font-bold text-rose-700">If Inaction (Held Locally)</p>
                      <p className="mt-1 text-lg font-bold text-rose-800">
                        {selectedItem.projected_inaction_wastage_kg ?? Math.round(selectedItem.surplus_kg * 0.45)} kg
                      </p>
                      <p className="text-[10px] text-stone-500">
                        ₹{(selectedItem.projected_inaction_wastage_cost ?? Math.round(selectedItem.surplus_kg * selectedItem.current_price_per_kg * 0.45)).toLocaleString()} spoilage loss
                      </p>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-3 border border-emerald-200 shadow-sm">
                      <p className="text-[10px] uppercase font-bold text-emerald-800">With Recommended Action</p>
                      <p className="mt-1 text-lg font-bold text-emerald-700">
                        {Math.round(selectedItem.recommended_action.expected_wastage_cost / (selectedItem.current_price_per_kg || 1))} kg
                      </p>
                      <p className="text-[10px] text-emerald-700 font-semibold">
                        {selectedItem.recommended_action.expected_wastage_cost === 0
                          ? "Zero Waste (100% Salvaged)"
                          : `Minimal loss (-₹${selectedItem.recommended_action.expected_wastage_cost})`}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Explainability: Why does KisanFlow recommend this? */}
                <div className="rounded-xl border border-leaf-200 bg-leaf-50/50 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-leaf-900">
                    <span>💡</span> Why Does KisanFlow Recommend This?
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-stone-700">
                    {selectedItem.why_recommended.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-leaf-700 font-bold">•</span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 8 Action Options Comparison Matrix */}
                <div>
                  <div className="flex items-baseline justify-between mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      Evaluated Action Alternatives (Objective Net Value)
                    </h3>
                    <span className="text-[11px] text-stone-400">Admin selects final option</span>
                  </div>

                  <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {allActions.map((action) => {
                      const isRecommended = action.action_type === selectedItem.recommended_action.action_type;
                      const isChosen = activeAction?.action_type === action.action_type;

                      return (
                        <div
                          key={action.action_type}
                          onClick={() => {
                            if (action.feasibility) {
                              setActiveAction(action);
                            }
                          }}
                          className={`rounded-xl border p-3.5 transition ${
                            !action.feasibility
                              ? "opacity-50 border-stone-200 bg-stone-50 cursor-not-allowed"
                              : isChosen
                              ? "border-stone-900 bg-stone-900 text-white shadow"
                              : isRecommended
                              ? "border-leaf-300 bg-leaf-50/70 hover:border-leaf-500 cursor-pointer"
                              : "border-stone-200 bg-white hover:border-stone-300 cursor-pointer"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                {isRecommended && (
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                      isChosen ? "bg-white text-stone-900" : "bg-leaf-700 text-white"
                                    }`}
                                  >
                                    TOP RECOMMENDATION
                                  </span>
                                )}
                                {!action.feasibility && (
                                  <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[9px] font-bold text-stone-700">
                                    NOT FEASIBLE
                                  </span>
                                )}
                                <span
                                  className={`text-xs font-bold ${
                                    isChosen ? "text-white" : "text-stone-900"
                                  }`}
                                >
                                  {action.title}
                                </span>
                              </div>
                              <p
                                className={`mt-1 text-[11px] ${
                                  isChosen ? "text-stone-300" : "text-stone-500"
                                }`}
                              >
                                {action.explanation}
                              </p>
                            </div>

                            <div className="text-right whitespace-nowrap">
                              <p
                                className={`text-sm font-bold ${
                                  isChosen ? "text-leaf-300" : "text-stone-900"
                                }`}
                              >
                                ₹{action.expected_net_value.toLocaleString()}
                              </p>
                              <p
                                className={`text-[10px] ${
                                  isChosen ? "text-stone-400" : "text-stone-400"
                                }`}
                              >
                                Expected Net
                              </p>
                            </div>
                          </div>

                          {/* Cost Breakdown pills */}
                          <div
                            className={`mt-2.5 flex flex-wrap gap-2 text-[10px] border-t pt-2 ${
                              isChosen ? "border-stone-800 text-stone-300" : "border-stone-100 text-stone-600"
                            }`}
                          >
                            <span>Gross: ₹{action.expected_revenue.toLocaleString()}</span>
                            {action.transport_cost > 0 && <span>• Transport: -₹{action.transport_cost.toLocaleString()}</span>}
                            {action.storage_cost > 0 && <span>• Storage: -₹{action.storage_cost.toLocaleString()}</span>}
                            {action.expected_wastage_cost > 0 && (
                              <span className={isChosen ? "text-rose-300" : "text-rose-600"}>
                                • Spoilage: -₹{action.expected_wastage_cost.toLocaleString()}
                              </span>
                            )}
                            {action.discount_loss > 0 && (
                              <span>• Margin Cut: -₹{action.discount_loss.toLocaleString()}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Decision Execution Bar */}
                <div className="border-t border-stone-200 pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-700">Selected Action:</span>
                    <span className="font-bold text-stone-900">{activeAction?.title}</span>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex-1">
                      <label className="text-[11px] font-medium text-stone-500">Action Quantity (kg):</label>
                      <input
                        type="number"
                        value={approvedQuantity}
                        onChange={(e) => setApprovedQuantity(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-900"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-[11px] font-medium text-stone-500">Admin Notes:</label>
                      <input
                        type="text"
                        placeholder="e.g. Dispatched to Jamshedpur"
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs text-stone-900"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      onClick={handleApproveAction}
                      disabled={isSubmitting || !activeAction?.feasibility}
                      className="w-full rounded-xl bg-leaf-700 py-2.5 text-xs font-bold text-white shadow hover:bg-leaf-800 disabled:opacity-50 transition"
                    >
                      {isSubmitting ? "Recording Approval..." : `✓ Approve Decision: ${activeAction?.action_type}`}
                    </button>

                    {activeAction?.action_type === "REDIRECT_TO_MARKET" && (
                      <a
                        href={`/logistics-simulator?destination=${encodeURIComponent(
                          activeAction.destination_market_or_buyer || "Jamshedpur"
                        )}&commodity=${encodeURIComponent(selectedItem.commodity)}`}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition"
                      >
                        <span>🚚</span> Connect to Route Optimization (Plan Transit)
                      </a>
                    )}

                    {activeAction?.action_type === "FIND_ALTERNATIVE_BUYER" && (
                      <a
                        href="/orders"
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition"
                      >
                        <span>🤝</span> Connect to Buyer Matching & Orders
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-96 items-center justify-center rounded-2xl border border-dashed border-stone-300 p-8 text-center text-stone-400">
                Select an inventory lot to review its AI explainability reasoning and 8-action evaluation matrix.
              </div>
            )}
          </div>
        </div>

        {/* ── Calculation Details Modal / Accordion ── */}
        {showFormulaModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div className="max-w-2xl w-full rounded-2xl border border-stone-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto space-y-4">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                <h3 className="text-base font-bold text-stone-900">
                  📐 KisanFlow Inventory Decision Engine Math & Models
                </h3>
                <button
                  onClick={() => setShowFormulaModal(false)}
                  className="rounded-lg p-1 text-stone-400 hover:text-stone-700"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs text-stone-700">
                <div className="rounded-xl bg-stone-50 p-4 border border-stone-200">
                  <p className="font-bold text-stone-900">1. Objective Value Maximization Function:</p>
                  <p className="mt-1 font-mono text-[11px] text-stone-800 bg-white p-2 rounded border border-stone-200">
                    Expected Net Value = Expected Revenue - Transport Cost - Storage Cost - Wastage Cost - Discount Loss
                  </p>
                  <ul className="mt-2 space-y-1 list-disc list-inside text-stone-600">
                    <li><strong>Expected Revenue:</strong> Gross produce valuation based on actual mandi price signals.</li>
                    <li><strong>Transport Cost:</strong> Road transit mileage calibrated from Google OR-Tools & OSRM distance matrices.</li>
                    <li><strong>Storage Cost:</strong> Cold-room maintenance per kg/day based on crop shelf-life tolerance.</li>
                    <li><strong>Wastage Cost:</strong> Crop-specific exponential decay factor applied to holding delay.</li>
                    <li><strong>Discount Loss:</strong> Margin surrendered for accelerated bulk offloading.</li>
                  </ul>
                </div>

                <div className="rounded-xl bg-stone-50 p-4 border border-stone-200">
                  <p className="font-bold text-stone-900">2. Composite Risk Score Weighting (0 to 100):</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div className="p-2 bg-white rounded border border-stone-200">Perishability Tier: 35%</div>
                    <div className="p-2 bg-white rounded border border-stone-200">Surplus Deficit: 30%</div>
                    <div className="p-2 bg-white rounded border border-stone-200">Shelf-Life Decay: 20%</div>
                    <div className="p-2 bg-white rounded border border-stone-200">Price Trend Drop: 15%</div>
                  </div>
                </div>

                <div className="rounded-xl bg-stone-50 p-4 border border-stone-200">
                  <p className="font-bold text-stone-900">3. Operational Principle:</p>
                  <p className="mt-1 text-stone-600">
                    The platform never assumes that perishable surplus must simply be dumped or sold at clearance rates. It systematically analyzes spatial arbitrage (redirection to nearby wholesale mandis), institutional buyers, and controlled storage before recommending price reductions.
                  </p>
                </div>
              </div>

              <div className="pt-2 text-right">
                <button
                  onClick={() => setShowFormulaModal(false)}
                  className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
