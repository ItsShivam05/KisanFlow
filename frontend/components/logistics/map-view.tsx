"use client";

import React, { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AgriLocation } from "./types";

type MapViewProps = {
  locations: AgriLocation[];
  kisanflowRouteCoordinates: [number, number][]; // [lng, lat]
  baselineRouteCoordinates?: [number, number][]; // [lng, lat]
  disruptedSegmentCoordinates?: [number, number][]; // [lng, lat]
  isDisrupted?: boolean;
  stopSequence?: { locationId: string; sequenceNumber: number }[];
  onMarkerClick?: (location: AgriLocation) => void;
};

// OpenStreetMap Standard Raster Style Definition
const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap Contributors",
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: "osm-layer",
      type: "raster",
      source: "osm",
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

export function MapView({
  locations,
  kisanflowRouteCoordinates,
  baselineRouteCoordinates,
  disruptedSegmentCoordinates,
  isDisrupted = false,
  stopSequence = [],
  onMarkerClick,
}: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const locationMarkersRef = useRef<{ [id: string]: maplibregl.Marker }>({});
  const [mapLoaded, setMapLoaded] = useState(false);
  const [activeLayerMode, setActiveLayerMode] = useState<"BOTH" | "KISANFLOW" | "BASELINE">("BOTH");

  // 1. Initialize MapLibre
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: OSM_STYLE,
      center: [85.4100, 23.3900], // Ranchi rural agri corridor center
      zoom: 10.9,
      pitch: 0,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: "KisanFlow • OpenStreetMap",
      }),
      "bottom-right"
    );

    map.on("load", () => {
      // 1. Baseline Route Source & Layers (Secondary, Indigo/Gray Dashed)
      map.addSource("baseline-route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: [] },
        },
      });

      map.addLayer({
        id: "baseline-route-casing",
        type: "line",
        source: "baseline-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#475569",
          "line-width": 6,
          "line-opacity": 0.25,
        },
      });

      map.addLayer({
        id: "baseline-route-line",
        type: "line",
        source: "baseline-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#6366f1",
          "line-width": 3.5,
          "line-dasharray": [2, 2],
          "line-opacity": 0.85,
        },
      });

      // 2. Disrupted Blocked Segment Source & Layers (Red Warning)
      map.addSource("disrupted-segment", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: [] },
        },
      });

      map.addLayer({
        id: "disrupted-segment-casing",
        type: "line",
        source: "disrupted-segment",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#fee2e2",
          "line-width": 10,
          "line-opacity": 0.8,
        },
      });

      map.addLayer({
        id: "disrupted-segment-line",
        type: "line",
        source: "disrupted-segment",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#dc2626",
          "line-width": 4.5,
          "line-dasharray": [3, 2],
          "line-opacity": 1.0,
        },
      });

      // 3. KisanFlow Optimized Route Source & Layers (Prominent Emerald Green)
      map.addSource("kisanflow-route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: [] },
        },
      });

      map.addLayer({
        id: "kisanflow-route-glow",
        type: "line",
        source: "kisanflow-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#064e3b",
          "line-width": 8,
          "line-opacity": 0.35,
        },
      });

      map.addLayer({
        id: "kisanflow-route-line",
        type: "line",
        source: "kisanflow-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#059669",
          "line-width": 5,
          "line-opacity": 0.95,
        },
      });

      map.addLayer({
        id: "kisanflow-route-inner",
        type: "line",
        source: "kisanflow-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#34d399",
          "line-width": 2,
          "line-opacity": 0.9,
        },
      });

      setMapLoaded(true);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // 2. Render Static Agricultural Location Markers (Farms & Ranchi Mandi) — NO TRUCK
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    // Remove old markers
    (Object.values(locationMarkersRef.current) as maplibregl.Marker[]).forEach((m) => m.remove());
    locationMarkersRef.current = {};

    locations.forEach((loc) => {
      // Find stop sequence if available
      const seqItem = stopSequence.find((s) => s.locationId === loc.id);
      const seqNumber = seqItem ? seqItem.sequenceNumber : null;

      const el = document.createElement("div");
      el.className = "kisan-stop-marker cursor-pointer transform transition-transform hover:scale-110";

      let icon = "🌾";
      let badgeBg = "bg-amber-500 text-white";
      let cardBorder = "border-amber-400 bg-amber-50/95 text-amber-950";
      let subtitle = `${(loc.quantity_kg ?? 0).toLocaleString()} kg ${loc.commodity || "Produce"}`;

      if (loc.type === "mandi") {
        icon = "🏪";
        badgeBg = "bg-emerald-600 text-white";
        cardBorder = "border-emerald-500 bg-emerald-50/95 text-emerald-950";
        subtitle = "Final Delivery Mandi";
      } else if (loc.type === "depot") {
        icon = "🏭";
        badgeBg = "bg-stone-700 text-white";
        cardBorder = "border-stone-400 bg-stone-50/95 text-stone-900";
        subtitle = "Vehicle Origin Hub";
      }

      el.innerHTML = `
        <div class="relative flex flex-col items-center">
          ${
            seqNumber !== null
              ? `<div class="absolute -top-3 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full ${badgeBg} text-[10px] font-black shadow-md border border-white z-10">
                  ${loc.type === "mandi" ? "🏁" : seqNumber}
                </div>`
              : ""
          }
          <div class="flex h-11 w-11 items-center justify-center rounded-2xl border-2 ${cardBorder} shadow-lg ring-2 ring-black/5">
            <span class="text-xl">${icon}</span>
          </div>
          <div class="mt-1 flex flex-col items-center rounded-lg border border-stone-200 bg-white/95 px-2.5 py-1 text-center shadow-md backdrop-blur-sm whitespace-nowrap">
            <span class="text-xs font-black text-stone-900">${loc.name.split(" ")[0]} ${loc.name.split(" ")[1] || ""}</span>
            <span class="text-[10px] font-bold text-stone-600">${subtitle}</span>
          </div>
        </div>
      `;

      el.addEventListener("click", () => {
        if (onMarkerClick) onMarkerClick(loc);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([loc.longitude, loc.latitude])
        .addTo(map);

      locationMarkersRef.current[loc.id] = marker;
    });
  }, [locations, mapLoaded, stopSequence, onMarkerClick]);

  // 3. Update Route Polylines on Map
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    // Update KisanFlow route
    const kfSource = map.getSource("kisanflow-route") as maplibregl.GeoJSONSource;
    if (kfSource) {
      const showKf = activeLayerMode === "BOTH" || activeLayerMode === "KISANFLOW";
      kfSource.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: showKf ? kisanflowRouteCoordinates : [],
        },
      });
    }

    // Update Baseline route
    const baseSource = map.getSource("baseline-route") as maplibregl.GeoJSONSource;
    if (baseSource) {
      const showBase = activeLayerMode === "BOTH" || activeLayerMode === "BASELINE";
      baseSource.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: showBase && baselineRouteCoordinates ? baselineRouteCoordinates : [],
        },
      });
    }

    // Update Disrupted segment
    const disSource = map.getSource("disrupted-segment") as maplibregl.GeoJSONSource;
    if (disSource) {
      disSource.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: isDisrupted && disruptedSegmentCoordinates ? disruptedSegmentCoordinates : [],
        },
      });
    }

    // Fit map bounds to encompass all locations & routes
    if (kisanflowRouteCoordinates.length > 1) {
      const bounds = new maplibregl.LngLatBounds();
      kisanflowRouteCoordinates.forEach((c) => bounds.extend(c));
      locations.forEach((l) => bounds.extend([l.longitude, l.latitude]));
      map.fitBounds(bounds, { padding: 50, maxZoom: 12.5 });
    }
  }, [
    kisanflowRouteCoordinates,
    baselineRouteCoordinates,
    disruptedSegmentCoordinates,
    isDisrupted,
    mapLoaded,
    activeLayerMode,
    locations,
  ]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 shadow-inner">
      {/* MapLibre Canvas Container */}
      <div ref={mapContainerRef} className="h-full w-full min-h-[460px]" />

      {/* Top Left: Route Layer Toggle Selector */}
      <div className="absolute left-4 top-4 z-10 flex flex-col gap-2">
        <div className="inline-flex rounded-xl border border-stone-200 bg-white/95 p-1 text-xs font-bold shadow-md backdrop-blur-md">
          <button
            type="button"
            onClick={() => setActiveLayerMode("BOTH")}
            className={`rounded-lg px-3 py-1.5 transition ${
              activeLayerMode === "BOTH"
                ? "bg-emerald-700 text-white shadow-sm"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            Show Both Routes
          </button>
          <button
            type="button"
            onClick={() => setActiveLayerMode("KISANFLOW")}
            className={`rounded-lg px-3 py-1.5 transition ${
              activeLayerMode === "KISANFLOW"
                ? "bg-emerald-700 text-white shadow-sm"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            ✨ KisanFlow Only
          </button>
          <button
            type="button"
            onClick={() => setActiveLayerMode("BASELINE")}
            className={`rounded-lg px-3 py-1.5 transition ${
              activeLayerMode === "BASELINE"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            ↔ Baseline Only
          </button>
        </div>

        {/* Disruption Warning Tag */}
        {isDisrupted && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/95 px-3 py-1.5 text-xs font-bold text-red-800 shadow-md backdrop-blur-sm animate-fade-in">
            <span>🚧</span>
            <span>NH-33 Segment Disrupted (Detour Activated)</span>
          </div>
        )}
      </div>

      {/* Bottom Map Legend */}
      <div className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-stone-200/80 bg-white/95 px-3.5 py-1.5 text-[11px] text-stone-700 shadow-md backdrop-blur-md">
        <div className="flex items-center gap-1.5 font-bold text-emerald-800">
          <span className="h-2.5 w-5 rounded-full bg-emerald-600 inline-block"></span>
          <span>KisanFlow Route (Optimized)</span>
        </div>

        <div className="flex items-center gap-1.5 font-semibold text-indigo-700">
          <span className="h-1.5 w-5 border-b-2 border-dashed border-indigo-600 inline-block"></span>
          <span>Baseline Route (Uncoordinated)</span>
        </div>

        {isDisrupted && (
          <div className="flex items-center gap-1.5 font-bold text-red-700">
            <span className="h-2 w-4 border-b-2 border-dashed border-red-600 inline-block"></span>
            <span>Blocked Link</span>
          </div>
        )}

        <div className="flex items-center gap-2 border-l border-stone-200 pl-2 text-stone-500">
          <span>🌾 3 Farms</span>
          <span>•</span>
          <span>🏪 Ranchi Mandi</span>
        </div>
      </div>
    </div>
  );
}
