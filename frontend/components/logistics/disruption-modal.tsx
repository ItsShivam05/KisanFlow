"use client";

import React from "react";
import { DisruptionEvent } from "./types";

type DisruptionModalProps = {
  disruption: DisruptionEvent;
  onConfirmReroute: () => void;
  onDismiss: () => void;
};

export function DisruptionModal({
  disruption,
  onConfirmReroute,
  onDismiss,
}: DisruptionModalProps) {
  if (!disruption.active || disruption.re_routed) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-2xl text-red-700">
            🚧
          </div>
          <div>
            <h3 className="text-base font-extrabold text-stone-900">
              {disruption.title}
            </h3>
            <p className="text-xs font-semibold text-red-700">
              Live Trip Exception Triggered
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-red-50/70 border border-red-100 p-3.5 text-xs text-stone-700 space-y-2">
          <p className="font-semibold text-red-900">
            {disruption.description}
          </p>
          <div className="border-t border-red-200/60 pt-2 text-[11px] text-stone-600 space-y-1">
            <div className="flex justify-between">
              <span>Truck Position:</span>
              <span className="font-mono font-bold text-stone-800">
                {disruption.frozen_lat.toFixed(4)}° N, {disruption.frozen_lng.toFixed(4)}° E
              </span>
            </div>
            <div className="flex justify-between">
              <span>Completed Stops:</span>
              <span className="font-semibold text-stone-800">
                {disruption.completed_stops.length > 0
                  ? disruption.completed_stops.join(", ")
                  : "Depot Origin"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Current Onboard Cargo:</span>
              <span className="font-semibold text-emerald-800">
                {disruption.frozen_load_kg.toLocaleString()} kg preserved
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-stone-50 border border-stone-200 p-3 text-xs text-stone-600">
          <div className="font-bold text-stone-800">KisanFlow Dynamic Re-Routing:</div>
          <p className="mt-1 text-[11px] leading-relaxed">
            The trip will <strong className="text-stone-900">NOT</strong> restart or teleport.
            KisanFlow will freeze completed checkpoints, preserve onboard produce, and re-solve OR-Tools with an alternative OSRM road detour from the truck&apos;s exact live coordinates.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition"
          >
            Review Map
          </button>
          <button
            type="button"
            onClick={onConfirmReroute}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-extrabold text-white shadow-md hover:bg-emerald-800 transition active:scale-[0.98]"
          >
            <span>🔄</span>
            <span>Re-optimize Route Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
