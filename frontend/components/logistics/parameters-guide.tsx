"use client";

import React, { useState } from "react";

type ParameterItem = {
  id: string;
  name: string;
  value: string;
  badge?: string;
  badgeColor?: string;
  explanation: string;
  icon: string;
};

const PARAMETERS: ParameterItem[] = [
  {
    id: "capacity",
    name: "Vehicle Capacity",
    value: "4,000 kg",
    badge: "Hard Constraint",
    badgeColor: "bg-emerald-100 text-emerald-800",
    explanation: "The vehicle cannot carry more than its physical capacity.",
    icon: "⚖️",
  },
  {
    id: "pickup",
    name: "Pickup Quantity",
    value: "Farm A: 1,000 kg • Farm B: 1,500 kg • Farm C: 500 kg (Total: 3,000 kg)",
    badge: "Invariant",
    badgeColor: "bg-blue-100 text-blue-800",
    explanation: "The route must collect the required produce without exceeding vehicle capacity.",
    icon: "📦",
  },
  {
    id: "distance",
    name: "Road Distance",
    value: "OSRM Real Road Distance",
    badge: "Objective",
    badgeColor: "bg-stone-100 text-stone-700",
    explanation: "Longer routes generally increase transportation cost and travel time.",
    icon: "🛣️",
  },
  {
    id: "time",
    name: "Travel Time",
    value: "Calculated via OSRM & Speed",
    badge: "Temporal",
    badgeColor: "bg-stone-100 text-stone-700",
    explanation: "Travel time matters because agricultural produce may be perishable and deliveries may have deadlines.",
    icon: "⏱️",
  },
  {
    id: "cost",
    name: "Transportation Cost",
    value: "₹20 / km",
    badge: "Rate",
    badgeColor: "bg-amber-100 text-amber-800",
    explanation: "Transportation contributes directly to the logistics cost.",
    icon: "⛽",
  },
  {
    id: "value",
    name: "Product Value",
    value: "₹32 / kg (Tomato)",
    badge: "Market Rate",
    badgeColor: "bg-emerald-100 text-emerald-800",
    explanation: "The value of the produce determines the economic impact of potential wastage.",
    icon: "🍅",
  },
  {
    id: "perishability",
    name: "Product Perishability",
    value: "HIGH (Tomato)",
    badge: "Risk Factor",
    badgeColor: "bg-red-100 text-red-800",
    explanation: "Highly perishable produce can incur greater losses when transportation takes longer.",
    icon: "⚠️",
  },
  {
    id: "deadline",
    name: "Delivery Deadline",
    value: "4:00 PM",
    badge: "Constraint",
    badgeColor: "bg-purple-100 text-purple-800",
    explanation: "The route should respect the required delivery time where the constraint is active.",
    icon: "⏰",
  },
  {
    id: "penalty",
    name: "Late Delivery Penalty",
    value: "₹1,000",
    badge: "Economic Penalty",
    badgeColor: "bg-rose-100 text-rose-800",
    explanation: "Late delivery can create an additional economic penalty.",
    icon: "📉",
  },
  {
    id: "fixed_cost",
    name: "Fixed Vehicle Cost",
    value: "₹1,000 / trip",
    badge: "Fixed Cost",
    badgeColor: "bg-stone-100 text-stone-700",
    explanation: "A vehicle may have a fixed operating cost in addition to distance-based transportation cost.",
    icon: "🚚",
  },
];

export function ParametersGuide() {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 text-sm font-bold">
            💡
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-stone-900">
              Why do we consider these parameters?
            </h3>
            <p className="text-[11px] text-stone-500">
              Agricultural logistics requires optimizing economics and perishability, not just distance.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="rounded-lg border border-stone-200 px-3 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition"
        >
          {isOpen ? "Collapse Guide ▲" : "Expand All 10 Parameters ▼"}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 animate-fade-in">
          {PARAMETERS.map((param, idx) => (
            <div
              key={param.id}
              className="rounded-xl border border-stone-100 bg-stone-50/70 p-3.5 hover:bg-stone-50 transition"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base">{param.icon}</span>
                  <span className="text-xs font-black text-stone-900">
                    {idx + 1}. {param.name}
                  </span>
                </div>
                {param.badge && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      param.badgeColor || "bg-stone-100 text-stone-700"
                    }`}
                  >
                    {param.badge}
                  </span>
                )}
              </div>

              <div className="mt-1.5 text-xs font-bold text-emerald-800">
                {param.value}
              </div>

              <p className="mt-1 text-[11px] leading-relaxed text-stone-600">
                &ldquo;{param.explanation}&rdquo;
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
