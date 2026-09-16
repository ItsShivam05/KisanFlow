"use client";

import React from "react";
import { TripStatus, DisruptionEvent } from "./types";

type SimulationControlsProps = {
  status: TripStatus;
  disruption: DisruptionEvent;
  speedMultiplier: number;
  onDispatch: () => void;
  onPauseToggle: () => void;
  onSimulateDisruption: () => void;
  onReroute: () => void;
  onCompleteDelivery: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
};

export function SimulationControls({
  status,
  disruption,
  speedMultiplier,
  onDispatch,
  onPauseToggle,
  onSimulateDisruption,
  onReroute,
  onCompleteDelivery,
  onReset,
  onSpeedChange,
}: SimulationControlsProps) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3.5">
        <div className="flex items-center gap-2">
          <span className="text-base">🕹️</span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
            Simulator Controls
          </h3>
        </div>

        {/* Speed Slider / Selector */}
        <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-500">
          <span>Speed:</span>
          {[1, 2, 5, 10].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSpeedChange(s)}
              className={`rounded px-2 py-0.5 text-xs font-extrabold transition ${
                speedMultiplier === s
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Main Action Buttons */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {status === "IDLE" && (
          <button
            type="button"
            onClick={onDispatch}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-800 transition active:scale-[0.98]"
          >
            <span>🚚</span>
            <span>Dispatch Vehicle</span>
          </button>
        )}

        {(status === "IN_TRANSIT" || status === "PAUSED") && (
          <>
            <button
              type="button"
              onClick={onPauseToggle}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition shadow-sm ${
                status === "PAUSED"
                  ? "bg-emerald-700 text-white hover:bg-emerald-800"
                  : "border border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100"
              }`}
            >
              <span>{status === "PAUSED" ? "▶ Resume Tracking" : "⏸ Pause Tracking"}</span>
            </button>

            {!disruption.active && (
              <button
                type="button"
                onClick={onSimulateDisruption}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 shadow-sm hover:bg-amber-100 transition active:scale-[0.98]"
              >
                <span>🚧</span>
                <span>Simulate Disruption</span>
              </button>
            )}

            {disruption.active && !disruption.re_routed && (
              <button
                type="button"
                onClick={onReroute}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-blue-700 transition active:scale-[0.98] animate-pulse"
              >
                <span>🔄</span>
                <span>Re-optimize Route</span>
              </button>
            )}

            {disruption.active && disruption.re_routed && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800">
                <span>🔄</span>
                <span>Re-routed via OR-Tools</span>
              </span>
            )}
          </>
        )}

        {status === "COMPLETED" && (
          <button
            type="button"
            onClick={onCompleteDelivery}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-teal-800 transition"
          >
            <span>✓</span>
            <span>View Trip Summary</span>
          </button>
        )}

        {/* Reset Button always accessible */}
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-600 shadow-sm hover:bg-stone-50 transition"
          title="Reset Simulation to Initial State"
        >
          <span>↺</span>
          <span>Reset Trip</span>
        </button>
      </div>
    </div>
  );
}
