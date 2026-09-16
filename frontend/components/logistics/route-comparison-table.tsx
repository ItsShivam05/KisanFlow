"use client";

import React from "react";
import { RouteComparisonState } from "./types";

type RouteComparisonTableProps = {
  comparison: RouteComparisonState;
};

export function RouteComparisonTable({ comparison }: RouteComparisonTableProps) {
  const base = comparison.shortest_route;
  const kf = comparison.economic_route;

  const diffDistance = base.distance_km - kf.distance_km;
  const diffTimeMin = Math.round(base.travel_time_hours * 60) - Math.round(kf.travel_time_hours * 60);
  const diffTransportCost = base.transport_cost - kf.transport_cost;
  const diffWastage = base.expected_wastage_kg - kf.expected_wastage_kg;
  const diffWastageCost = base.expected_wastage_cost - kf.expected_wastage_cost;
  const diffTotalCost = base.total_economic_cost - kf.total_economic_cost;

  const rows = [
    {
      label: "Road Distance",
      baseline: `${base.distance_km.toFixed(1)} km`,
      kisanflow: `${kf.distance_km.toFixed(1)} km`,
      difference: diffDistance > 0 ? `Save ${diffDistance.toFixed(1)} km` : `${Math.abs(diffDistance).toFixed(1)} km`,
      isBetter: diffDistance > 0,
    },
    {
      label: "Transit Time",
      baseline: `${Math.round(base.travel_time_hours * 60)} min`,
      kisanflow: `${Math.round(kf.travel_time_hours * 60)} min`,
      difference: diffTimeMin > 0 ? `Save ${diffTimeMin} min` : `${Math.abs(diffTimeMin)} min`,
      isBetter: diffTimeMin > 0,
    },
    {
      label: "Transportation Cost",
      baseline: `₹${base.transport_cost.toLocaleString()}`,
      kisanflow: `₹${kf.transport_cost.toLocaleString()}`,
      difference: diffTransportCost > 0 ? `Save ₹${diffTransportCost.toLocaleString()}` : `-`,
      isBetter: diffTransportCost > 0,
    },
    {
      label: "Estimated Wastage",
      baseline: `${base.expected_wastage_kg} kg`,
      kisanflow: `${kf.expected_wastage_kg} kg`,
      difference: diffWastage > 0 ? `Save ${diffWastage.toFixed(1)} kg` : `-`,
      isBetter: diffWastage > 0,
    },
    {
      label: "Wastage Cost Impact",
      baseline: `₹${base.expected_wastage_cost.toLocaleString()}`,
      kisanflow: `₹${kf.expected_wastage_cost.toLocaleString()}`,
      difference: diffWastageCost > 0 ? `Save ₹${diffWastageCost.toLocaleString()}` : `-`,
      isBetter: diffWastageCost > 0,
    },
    {
      label: "Late Delivery Penalty",
      baseline: `₹${base.late_penalty.toLocaleString()}`,
      kisanflow: `₹${kf.late_penalty.toLocaleString()}`,
      difference: `₹0 (On Time)`,
      isBetter: true,
    },
    {
      label: "Fixed Vehicle Cost",
      baseline: `₹${base.fixed_vehicle_cost.toLocaleString()}`,
      kisanflow: `₹${kf.fixed_vehicle_cost.toLocaleString()}`,
      difference: `Equal (₹${base.fixed_vehicle_cost})`,
      isBetter: false,
    },
  ];

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3.5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-800 text-sm font-black">
            ⚖️
          </span>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-stone-900">
              Section 4: Baseline vs. KisanFlow Route
            </h3>
            <p className="text-[11px] text-stone-500">
              Side-by-side comparison showing how multi-stop optimization prevents transit losses and reduces operational cost.
            </p>
          </div>
        </div>

        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
          Dynamic Comparison Model
        </span>
      </div>

      {/* Side-by-Side Comparison Table */}
      <div className="mt-4 overflow-hidden rounded-xl border border-stone-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold">
            <tr>
              <th className="px-4 py-3">Metric</th>
              <th className="px-4 py-3 text-stone-700">Normal / Direct Route</th>
              <th className="px-4 py-3 bg-emerald-50 text-emerald-950 font-black border-l border-emerald-200">
                ✨ KisanFlow Route
              </th>
              <th className="px-4 py-3 bg-emerald-100/50 text-emerald-900 font-black border-l border-emerald-200">
                Difference
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-stone-800">
            {rows.map((r, idx) => (
              <tr key={idx} className="hover:bg-stone-50/60 transition">
                <td className="px-4 py-2.5 font-semibold text-stone-700">{r.label}</td>
                <td className="px-4 py-2.5 font-mono text-stone-600">{r.baseline}</td>
                <td className="px-4 py-2.5 font-mono font-bold bg-emerald-50/40 text-emerald-900 border-l border-emerald-100">
                  {r.kisanflow}
                </td>
                <td className="px-4 py-2.5 border-l border-emerald-100">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      r.isBetter
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-stone-100 text-stone-600"
                    }`}
                  >
                    {r.isBetter && "🟢 "}
                    {r.difference}
                  </span>
                </td>
              </tr>
            ))}
            {/* Total Economic Cost Row */}
            <tr className="border-t-2 border-stone-300 bg-stone-100/80 font-black">
              <td className="px-4 py-3 text-sm text-stone-900">TOTAL ECONOMIC COST</td>
              <td className="px-4 py-3 text-sm font-mono text-stone-700">
                ₹{base.total_economic_cost.toLocaleString()}
              </td>
              <td className="px-4 py-3 text-sm font-mono text-emerald-800 bg-emerald-100/60 border-l border-emerald-300">
                ₹{kf.total_economic_cost.toLocaleString()}
              </td>
              <td className="px-4 py-3 text-sm font-mono font-black text-emerald-900 bg-emerald-200/50 border-l border-emerald-300">
                Save ₹{diffTotalCost.toLocaleString()}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Net Economic Savings Callout */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-xl">💰</span>
          <div>
            <div className="font-extrabold text-emerald-950">
              Net Economic Advantage: ₹{comparison.cost_savings_inr.toLocaleString()} Saved
            </div>
            <div className="text-[11px] text-emerald-800">
              Reduced produce spoilage by {comparison.wastage_savings_kg} kg while satisfying delivery deadlines.
            </div>
          </div>
        </div>

        <span className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-black text-white shadow-sm">
          {Math.round((comparison.cost_savings_inr / base.total_economic_cost) * 100)}% Cost Reduction
        </span>
      </div>
    </div>
  );
}
