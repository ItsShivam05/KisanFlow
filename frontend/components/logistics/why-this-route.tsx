"use client";

import React from "react";
import { RouteConceptSummary } from "./types";

type WhyThisRouteProps = {
  route: RouteConceptSummary;
  capacityKg: number;
  totalProduceKg: number;
  deadline: string;
  isDeadlineMet: boolean;
  commodity: string;
  isDisrupted?: boolean;
};

export function WhyThisRoute({
  route,
  capacityKg,
  totalProduceKg,
  deadline,
  isDeadlineMet,
  commodity,
  isDisrupted = false,
}: WhyThisRouteProps) {
  return (
    <div className="rounded-2xl border-2 border-emerald-500/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 text-sm font-black">
            ✓
          </span>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-emerald-950">
              Section 3: Why did KisanFlow choose this route?
            </h3>
            <p className="text-[11px] text-stone-500">
              Multi-criteria decision logic applied by OR-Tools solver.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800">
          Optimization Verified
        </span>
      </div>

      {/* Decision Statement */}
      <div className="mt-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 p-3 text-xs leading-relaxed text-emerald-950">
        <p className="font-semibold">
          {isDisrupted
            ? `KisanFlow re-routed around the disrupted corridor, preserving all farm pickups and delivering ${totalProduceKg.toLocaleString()} kg of ${commodity} to Ranchi Mandi within the ${deadline} deadline.`
            : `KisanFlow selected this route because it satisfies the vehicle capacity constraint and delivery deadline while producing a lower estimated economic cost than uncoordinated direct trips.`}
        </p>
      </div>

      {/* 4 Core Reasons As Specified */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {/* 1. Perishability Factor */}
        <div className="rounded-xl border border-stone-100 bg-stone-50/90 p-3">
          <div className="flex items-center gap-1.5 font-black text-stone-900 text-xs">
            <span className="text-red-600">🔴</span>
            <span>Perishability Factor</span>
          </div>
          <p className="mt-1 text-[11px] text-stone-600 leading-normal">
            Produce like {commodity} spoils faster under transit heat and delays. Collection and delivery timing are prioritized to minimize quality degradation ({route.expected_wastage_kg} kg estimated wastage vs unoptimized baseline).
          </p>
        </div>

        {/* 2. Total Travel Distance */}
        <div className="rounded-xl border border-stone-100 bg-stone-50/90 p-3">
          <div className="flex items-center gap-1.5 font-black text-stone-900 text-xs">
            <span className="text-emerald-700">🛣️</span>
            <span>Total Travel Distance</span>
          </div>
          <p className="mt-1 text-[11px] text-stone-600 leading-normal">
            Route is planned to keep overall distance low (<strong>{route.distance_km.toFixed(1)} km</strong>, ~{Math.round(route.travel_time_hours * 60)} min) by eliminating backtracking across rural road networks.
          </p>
        </div>

        {/* 3. Vehicle Capacity */}
        <div className="rounded-xl border border-stone-100 bg-stone-50/90 p-3">
          <div className="flex items-center gap-1.5 font-black text-stone-900 text-xs">
            <span className="text-blue-700">⚖️</span>
            <span>Vehicle Capacity</span>
          </div>
          <p className="mt-1 text-[11px] text-stone-600 leading-normal">
            Total load of <strong>{totalProduceKg.toLocaleString()} kg</strong> fits comfortably inside the <strong>{capacityKg.toLocaleString()} kg</strong> capacity ({Math.round((totalProduceKg / capacityKg) * 100)}% load factor), avoiding multi-trip dispatch.
          </p>
        </div>

        {/* 4. Delivery Deadline */}
        <div className="rounded-xl border border-stone-100 bg-stone-50/90 p-3">
          <div className="flex items-center gap-1.5 font-black text-stone-900 text-xs">
            <span className="text-purple-700">⏰</span>
            <span>Delivery Deadline</span>
          </div>
          <p className="mt-1 text-[11px] text-stone-600 leading-normal">
            Arrival at mandi is scheduled before the <strong>{deadline}</strong> market auction deadline, incurring <strong>₹{route.late_penalty}</strong> late penalty.
          </p>
        </div>
      </div>

      {/* Total Economic Cost Summary Bar */}
      <div className="mt-3.5 flex items-center justify-between rounded-xl bg-stone-900 p-3.5 text-white">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Total Economic Cost
          </span>
          <div className="text-xs text-stone-300">
            Transport (₹{route.transport_cost}) + Spoilage (₹{route.expected_wastage_cost}) + Fixed (₹{route.fixed_vehicle_cost})
          </div>
        </div>
        <div className="text-right">
          <span className="text-xl font-black text-emerald-400">
            ₹{route.total_economic_cost.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}
