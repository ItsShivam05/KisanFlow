"use client";

import React from "react";
import { RouteComparisonState, TripTelemetry } from "./types";

type TripEconomicsProps = {
  telemetry: TripTelemetry;
  comparison?: RouteComparisonState;
};

export function TripEconomics({ telemetry, comparison }: TripEconomicsProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* 1. Trip Economics Card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-6">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-base">💰</span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">
              Trip Economics
            </h3>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
            Multi-Factor Objective
          </span>
        </div>

        <div className="mt-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-stone-600">Transportation Cost (Road distance × ₹20/km)</span>
            <span className="font-bold text-stone-900">
              ₹{telemetry.transport_cost.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-stone-600">Estimated Wastage</span>
              <span className="rounded bg-amber-50 px-1 py-0.2 text-[9px] font-bold text-amber-700 border border-amber-200">
                {telemetry.expected_wastage_kg} kg loss
              </span>
            </div>
            <span className="font-bold text-stone-900">
              ₹{telemetry.expected_wastage_cost.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-stone-600">Late Delivery Penalty</span>
            <span className={`font-bold ${telemetry.late_penalty > 0 ? "text-red-600" : "text-stone-400"}`}>
              ₹{telemetry.late_penalty.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-stone-600">Fixed Vehicle Mobilization Cost</span>
            <span className="font-bold text-stone-900">
              ₹{telemetry.fixed_vehicle_cost.toLocaleString()}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-dashed border-stone-200 pt-3">
            <div>
              <span className="text-sm font-extrabold text-stone-900">Total Economic Cost</span>
              <div className="text-[10px] text-stone-400">
                Transport + Spoilage + Delay + Fixed
              </div>
            </div>
            <div className="text-right">
              <span className="text-lg font-black text-emerald-700">
                ₹{telemetry.total_economic_cost.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Route Comparison Card: Shortest Route vs KisanFlow Economic Route */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-6">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-base">⚖️</span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">
              Route Comparison
            </h3>
          </div>
          <span className="text-[10px] font-semibold text-stone-400">
            Distance vs Economic Optimization
          </span>
        </div>

        {comparison ? (
          <div className="mt-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              {/* Route A: Shortest Route */}
              <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3">
                <div className="font-bold text-stone-600">Shortest Route</div>
                <div className="mt-1 text-sm font-extrabold text-stone-800">
                  {comparison.shortest_route.distance_km} km
                </div>
                <div className="mt-2 space-y-1 text-[11px] text-stone-600">
                  <div className="flex justify-between">
                    <span>Travel Time:</span>
                    <span className="font-semibold">{comparison.shortest_route.travel_time_hours}h</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transport:</span>
                    <span className="font-semibold">₹{comparison.shortest_route.transport_cost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Est. Wastage:</span>
                    <span className="font-semibold text-amber-700">₹{comparison.shortest_route.expected_wastage_cost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-t border-stone-200 pt-1 font-bold text-stone-900">
                    <span>Total Cost:</span>
                    <span>₹{comparison.shortest_route.total_economic_cost.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Route B: KisanFlow Economic Route */}
              <div className="rounded-xl border-2 border-emerald-500/80 bg-emerald-50/40 p-3 relative">
                <div className="absolute -top-2 right-2 rounded-full bg-emerald-700 px-1.5 py-0.2 text-[9px] font-extrabold text-white">
                  OPTIMAL
                </div>
                <div className="font-extrabold text-emerald-900">KisanFlow Route</div>
                <div className="mt-1 text-sm font-black text-emerald-800">
                  {comparison.economic_route.distance_km} km
                </div>
                <div className="mt-2 space-y-1 text-[11px] text-stone-700">
                  <div className="flex justify-between">
                    <span>Travel Time:</span>
                    <span className="font-semibold">{comparison.economic_route.travel_time_hours}h</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transport:</span>
                    <span className="font-semibold">₹{comparison.economic_route.transport_cost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Est. Wastage:</span>
                    <span className="font-semibold text-emerald-800">₹{comparison.economic_route.expected_wastage_cost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-t border-emerald-200 pt-1 font-extrabold text-emerald-900">
                    <span>Total Cost:</span>
                    <span>₹{comparison.economic_route.total_economic_cost.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Savings Callout */}
            <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-900">
              <span className="flex items-center gap-1.5">
                <span>🌱</span>
                <span>Net Economic Savings:</span>
              </span>
              <span className="text-sm font-black text-emerald-800">
                ₹{comparison.cost_savings_inr.toLocaleString()} (saves {comparison.wastage_savings_kg} kg produce)
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex h-32 items-center justify-center rounded-xl border border-dashed border-stone-200 text-xs text-stone-400">
            Calculating comparative routes...
          </div>
        )}
      </div>
    </div>
  );
}
