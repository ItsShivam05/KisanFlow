"use client";

import React from "react";
import { TripTelemetry, TruckState, DisruptionEvent } from "./types";

type CompletionModalProps = {
  isOpen: boolean;
  truck: TruckState;
  telemetry: TripTelemetry;
  disruption: DisruptionEvent;
  onClose: () => void;
  onReset: () => void;
};

export function CompletionModal({
  isOpen,
  truck,
  telemetry,
  disruption,
  onClose,
  onReset,
}: CompletionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg rounded-3xl border border-emerald-200 bg-white p-7 shadow-2xl">
        {/* Header Badge */}
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-2xl text-emerald-700">
              ✓
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                <span>Ranchi Mandi Terminal</span>
              </div>
              <h2 className="text-xl font-black text-stone-900">
                Delivery Completed
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Mission Summary Subtitle */}
        <p className="mt-4 text-xs text-stone-600 leading-relaxed">
          Agricultural transport completed for <strong className="text-stone-800">{truck.name}</strong>. Produce successfully consolidated from 3 rural farms across Ranchi and delivered to <strong className="text-stone-800">Pandra Krishi Bazar Mandi</strong>.
        </p>

        {/* Metrics Grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl border border-stone-100 bg-stone-50/80 p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Total Distance Traveled
            </span>
            <div className="mt-1 text-base font-black text-stone-900">
              {telemetry.total_distance_km.toFixed(1)} km
            </div>
            <div className="text-[10px] text-stone-500">Real road network (OSRM)</div>
          </div>

          <div className="rounded-2xl border border-stone-100 bg-stone-50/80 p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Total Produce Delivered
            </span>
            <div className="mt-1 text-base font-black text-emerald-800">
              {telemetry.current_load_kg.toLocaleString()} kg
            </div>
            <div className="text-[10px] text-stone-500">{truck.commodity} (100% fulfilled)</div>
          </div>

          <div className="rounded-2xl border border-stone-100 bg-stone-50/80 p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Transportation Cost
            </span>
            <div className="mt-1 text-base font-black text-stone-900">
              ₹{telemetry.transport_cost.toLocaleString()}
            </div>
            <div className="text-[10px] text-stone-500">Rate: ₹{truck.cost_per_km}/km</div>
          </div>

          <div className="rounded-2xl border border-stone-100 bg-stone-50/80 p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Estimated Wastage
            </span>
            <div className="mt-1 text-base font-black text-amber-700">
              {telemetry.expected_wastage_kg} kg (₹{telemetry.expected_wastage_cost.toLocaleString()})
            </div>
            <div className="text-[10px] text-stone-500">{truck.perishability} perishability index</div>
          </div>

          <div className="rounded-2xl border border-stone-100 bg-stone-50/80 p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Delivery Deadline Status
            </span>
            <div className="mt-1 text-sm font-black text-emerald-800">
              ✓ On Schedule (4:00 PM)
            </div>
            <div className="text-[10px] text-stone-500">Late Penalty: ₹0</div>
          </div>

          <div className="rounded-2xl border border-stone-100 bg-stone-50/80 p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Dynamic Re-optimizations
            </span>
            <div className="mt-1 text-sm font-black text-blue-700">
              {disruption.re_routed ? "1 (Detour via NH-33)" : "0 (Direct optimal)"}
            </div>
            <div className="text-[10px] text-stone-500">OR-Tools + OSRM Solver</div>
          </div>
        </div>

        {/* Total Cost Highlight */}
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-700 p-4 text-white shadow-md">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              Total Economic Cost
            </div>
            <div className="text-[11px] text-emerald-100">
              Transport + Spoilage + Mobilization
            </div>
          </div>
          <div className="text-2xl font-black">
            ₹{telemetry.total_economic_cost.toLocaleString()}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition"
          >
            Review Map
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-emerald-900 transition active:scale-[0.98]"
          >
            <span>↺</span>
            <span>Run New Simulation</span>
          </button>
        </div>
      </div>
    </div>
  );
}
