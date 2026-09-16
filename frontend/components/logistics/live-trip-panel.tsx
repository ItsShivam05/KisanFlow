"use client";

import React from "react";
import { TripTelemetry, TruckState, DisruptionEvent } from "./types";

type LiveTripPanelProps = {
  truck: TruckState;
  telemetry: TripTelemetry;
  disruption: DisruptionEvent;
};

export function LiveTripPanel({ truck, telemetry, disruption }: LiveTripPanelProps) {
  const loadPercentage = Math.min(100, Math.round((telemetry.current_load_kg / truck.capacity_kg) * 100));

  let statusBadge = (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-100 px-3 py-1 text-xs font-bold text-stone-700">
      <span className="h-2 w-2 rounded-full bg-stone-400"></span>
      Ready to Dispatch
    </span>
  );

  if (telemetry.status === "IN_TRANSIT") {
    statusBadge = (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
        🟢 In Transit
      </span>
    );
  } else if (telemetry.status === "PAUSED") {
    statusBadge = (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
        <span className="h-2 w-2 rounded-full bg-amber-500"></span>
        ⏸ Tracking Paused
      </span>
    );
  } else if (telemetry.status === "DISRUPTED") {
    statusBadge = (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-800">
        <span className="h-2 w-2 rounded-full bg-red-500 animate-ping"></span>
        🚧 Road Disrupted (Re-routing)
      </span>
    );
  } else if (telemetry.status === "COMPLETED") {
    statusBadge = (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
        <span className="h-2 w-2 rounded-full bg-teal-600"></span>
        ✓ Delivery Completed
      </span>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      {/* Header & Status */}
      <div className="flex items-center justify-between border-b border-stone-100 pb-3.5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Trip Status
          </span>
          <div className="mt-1">{statusBadge}</div>
        </div>
        <div className="text-right">
          <div className="text-base font-extrabold text-stone-900">{truck.name}</div>
          <div className="text-xs font-semibold text-emerald-700">
            {truck.commodity} • {truck.perishability} Perishability
          </div>
        </div>
      </div>

      {/* Cargo Payload Progress */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-stone-600">Vehicle Cargo Payload</span>
          <span className="text-stone-900 font-extrabold">
            {telemetry.current_load_kg.toLocaleString()} / {truck.capacity_kg.toLocaleString()} kg
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            className={`h-full transition-all duration-500 ${
              loadPercentage > 90 ? "bg-amber-500" : "bg-emerald-600"
            }`}
            style={{ width: `${loadPercentage}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-stone-400">
          <span>0 kg (Empty)</span>
          <span>{loadPercentage}% capacity used</span>
          <span>{truck.capacity_kg} kg (Max)</span>
        </div>
      </div>

      {/* Telemetry Metrics Grid */}
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-stone-100 pt-4">
        <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Next Destination
          </span>
          <div className="mt-0.5 truncate text-sm font-bold text-stone-800">
            {telemetry.next_stop_name || "Ranchi Mandi"}
          </div>
          <div className="text-[11px] text-stone-500">
            {telemetry.status === "COMPLETED" ? "Arrived" : "Approaching stop"}
          </div>
        </div>

        <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Estimated Arrival (ETA)
          </span>
          <div className="mt-0.5 text-sm font-extrabold text-emerald-800">
            {telemetry.eta_time}
          </div>
          <div className="text-[11px] text-stone-500">
            {telemetry.remaining_distance_km.toFixed(1)} km remaining
          </div>
        </div>

        <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Delivery Deadline
          </span>
          <div className="mt-0.5 text-sm font-bold text-stone-800">
            {truck.delivery_deadline}
          </div>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <span>✓ On schedule</span>
          </div>
        </div>

        <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Transport Cost
          </span>
          <div className="mt-0.5 text-sm font-extrabold text-stone-900">
            ₹{telemetry.transport_cost.toLocaleString()}
          </div>
          <div className="text-[11px] text-stone-500">Rate: ₹{truck.cost_per_km}/km</div>
        </div>
      </div>

      {/* Real-Time Cargo Pickup Event Banner */}
      {telemetry.pickup_notifications.length > 0 && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs font-semibold text-emerald-900 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="text-base">📦</span>
            <span>{telemetry.pickup_notifications[telemetry.pickup_notifications.length - 1]}</span>
          </div>
        </div>
      )}

      {/* Disruption Alert if Active */}
      {disruption.active && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 animate-pulse">
          <div className="font-bold flex items-center gap-1.5">
            <span>⚠️</span> {disruption.title}
          </div>
          <div className="mt-1 text-[11px] text-amber-800">
            {disruption.description}
          </div>
        </div>
      )}
    </div>
  );
}
