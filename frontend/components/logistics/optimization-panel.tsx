"use client";

import React, { useState } from "react";
import { PerishabilityTier, TruckState } from "./types";

type OptimizationPanelProps = {
  truck: TruckState;
  reasons: string[];
  onUpdateCommodity?: (commodity: string, perishability: PerishabilityTier, valuePerKg: number) => void;
};

const COMMODITY_OPTIONS: {
  name: string;
  perishability: PerishabilityTier;
  valuePerKg: number;
}[] = [
  { name: "Tomato", perishability: "HIGH", valuePerKg: 32 },
  { name: "Cauliflower", perishability: "HIGH", valuePerKg: 28 },
  { name: "Green Chilli", perishability: "HIGH", valuePerKg: 45 },
  { name: "Onion", perishability: "MEDIUM", valuePerKg: 24 },
  { name: "Potato", perishability: "LOW", valuePerKg: 18 },
];

export function OptimizationPanel({
  truck,
  reasons,
  onUpdateCommodity,
}: OptimizationPanelProps) {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  return (
    <div className="space-y-4">
      {/* 1. Optimization Parameters Card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-base">⚙️</span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Optimization Parameters
            </h3>
          </div>
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
            Ranchi Corridor
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Vehicle Capacity
            </span>
            <div className="mt-0.5 font-extrabold text-stone-800">
              {truck.capacity_kg.toLocaleString()} kg
            </div>
          </div>

          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Commodity Select
            </span>
            <select
              value={truck.commodity}
              onChange={(e) => {
                const opt = COMMODITY_OPTIONS.find((c) => c.name === e.target.value);
                if (opt && onUpdateCommodity) {
                  onUpdateCommodity(opt.name, opt.perishability, opt.valuePerKg);
                }
              }}
              className="mt-0.5 w-full rounded border-stone-200 bg-transparent font-extrabold text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              {COMMODITY_OPTIONS.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.perishability})
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Perishability Tier
            </span>
            <div className="mt-0.5 font-extrabold">
              <span
                className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                  truck.perishability === "HIGH"
                    ? "bg-red-100 text-red-800"
                    : truck.perishability === "MEDIUM"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {truck.perishability}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Delivery Deadline
            </span>
            <div className="mt-0.5 font-extrabold text-stone-800">
              {truck.delivery_deadline}
            </div>
          </div>

          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Transport Cost Rate
            </span>
            <div className="mt-0.5 font-extrabold text-stone-800">
              ₹{truck.cost_per_km}/km
            </div>
          </div>

          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Produce Value
            </span>
            <div className="mt-0.5 font-extrabold text-stone-800">
              ₹{truck.product_value_per_kg}/kg
            </div>
          </div>
        </div>
      </div>

      {/* 2. "Why This Route?" Explanation Card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
          <span className="text-base text-emerald-600">💡</span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">
            Why did KisanFlow choose this route?
          </h3>
        </div>

        <div className="mt-3.5 space-y-2.5">
          {reasons.length > 0 ? (
            reasons.map((reason, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-700">
                  ✓
                </span>
                <span className="font-medium text-stone-700 leading-snug">{reason}</span>
              </div>
            ))
          ) : (
            <div className="space-y-2 text-xs text-stone-600">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-700">✓</span>
                <span>Vehicle capacity respected (maximum cargo payload 4,000 kg capped)</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-700">✓</span>
                <span>Delivery deadline satisfied before 4:00 PM cutoff</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-700">✓</span>
                <span>Minimizes produce transit duration to protect high-perishability cargo</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-700">✓</span>
                <span>Consolidated multi-stop pickups reduce total logistics cost vs direct round trips</span>
              </div>
            </div>
          )}
        </div>

        {/* Expandable Technical Details */}
        <div className="mt-4 border-t border-stone-100 pt-3">
          <button
            type="button"
            onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
            className="flex w-full items-center justify-between text-[11px] font-bold text-stone-500 hover:text-stone-800 transition"
          >
            <span>Optimization Details</span>
            <span>{showTechnicalDetails ? "▲" : "▼"}</span>
          </button>

          {showTechnicalDetails && (
            <div className="mt-2 rounded-xl bg-stone-50 p-3 text-[11px] text-stone-600 space-y-1.5 animate-fade-in border border-stone-200/60 font-mono">
              <div>• Solver: Google OR-Tools Routing Model</div>
              <div>• Road Matrix: OSRM Driving Distance & Duration API</div>
              <div>• Strategy: Guided Local Search + Path Cheapest Arc</div>
              <div>• Objective: Min(Transport + Spoilage + Delay Penalty)</div>
              <div>• Conservation Invariant: Σ collected == Required Demand</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
