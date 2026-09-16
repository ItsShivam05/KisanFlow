/**
 * OSRM Road Routing Service for KisanFlow Logistics Simulator.
 * Connects to OpenStreetMap's OSRM router to obtain real-world road distances,
 * travel durations, and high-precision GeoJSON route polylines across Ranchi & Jharkhand.
 * Includes graceful, clearly-labelled fallback routes if external routing is offline.
 */

// Key demo locations for Ranchi Agricultural Cluster
export const DEMO_LOCATIONS = {
  depot: {
    id: "depot",
    name: "Ranchi Central Logistics Depot",
    type: "depot" as const,
    latitude: 23.3600,
    longitude: 85.3900,
    quantity_kg: 0,
    commodity: "Tomato",
    village: "Tatisilwai, Ranchi",
    contact: "+91 94311 20001",
  },
  farmA: {
    id: "farm-a",
    name: "Farm A (Ormanjhi Green Farms)",
    type: "farm" as const,
    latitude: 23.4800,
    longitude: 85.4800,
    quantity_kg: 1000,
    commodity: "Tomato",
    village: "Ormanjhi, Ranchi",
    contact: "Mahesh Mahto (+91 98351 44102)",
  },
  farmB: {
    id: "farm-b",
    name: "Farm B (Angara Farmer Producer Co.)",
    type: "farm" as const,
    latitude: 23.4150,
    longitude: 85.5200,
    quantity_kg: 1500,
    commodity: "Tomato",
    village: "Angara, Ranchi",
    contact: "Sita Devi (+91 94701 88319)",
  },
  farmC: {
    id: "farm-c",
    name: "Farm C (Namkum Progressive Growers)",
    type: "farm" as const,
    latitude: 23.3300,
    longitude: 85.3750,
    quantity_kg: 500,
    commodity: "Tomato",
    village: "Namkum, Ranchi",
    contact: "Birsa Munda (+91 91234 56789)",
  },
  mandi: {
    id: "mandi",
    name: "Ranchi Mandi (Pandra Krishi Bazar)",
    type: "mandi" as const,
    latitude: 23.3850,
    longitude: 85.2810,
    quantity_kg: 0,
    commodity: "Tomato",
    village: "Pandra, Ranchi",
    contact: "Bazar Samiti Desk (+91 651 228001)",
  },
};

export type RoadRouteResult = {
  coordinates: [number, number][]; // [lng, lat]
  distanceKm: number;
  durationMinutes: number;
  isFallback: boolean;
  legs: {
    fromName: string;
    toName: string;
    distanceKm: number;
    durationMinutes: number;
  }[];
};

/**
 * Generate interpolated road fallback points between two coordinates
 */
function interpolatePoints(
  start: [number, number],
  end: [number, number],
  count: number = 30
): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    // Add small realistic road-like curvature
    const sinOffset = Math.sin(t * Math.PI) * 0.008;
    const cosOffset = Math.sin(t * Math.PI * 2) * 0.004;
    points.push([
      start[0] + (end[0] - start[0]) * t + sinOffset,
      start[1] + (end[1] - start[1]) * t + cosOffset,
    ]);
  }
  return points;
}

/**
 * Fallback route builder connecting the demo locations
 */
function buildFallbackRoute(
  stops: { name: string; lng: number; lat: number }[]
): RoadRouteResult {
  let allCoords: [number, number][] = [];
  let totalDistKm = 0;
  let totalDurMins = 0;
  const legs = [];

  for (let i = 0; i < stops.length - 1; i++) {
    const s1 = stops[i];
    const s2 = stops[i + 1];
    // Haversine approximation * 1.28 road circuity
    const dLat = (s2.lat - s1.lat) * (Math.PI / 180);
    const dLng = (s2.lng - s1.lng) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(s1.lat * (Math.PI / 180)) *
        Math.cos(s2.lat * (Math.PI / 180)) *
        Math.sin(dLng / 2) ** 2;
    const dist = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.28;
    const dur = (dist / 38) * 60; // 38 km/h rural road average

    totalDistKm += dist;
    totalDurMins += dur;
    legs.push({
      fromName: s1.name,
      toName: s2.name,
      distanceKm: Math.round(dist * 10) / 10,
      durationMinutes: Math.round(dur),
    });

    const subPoints = interpolatePoints([s1.lng, s1.lat], [s2.lng, s2.lat], 25);
    if (i > 0) subPoints.shift();
    allCoords = allCoords.concat(subPoints);
  }

  return {
    coordinates: allCoords,
    distanceKm: Math.round(totalDistKm * 10) / 10,
    durationMinutes: Math.round(totalDurMins),
    isFallback: true,
    legs,
  };
}

/**
 * Query OSRM road route service with timeout & reliable fallback
 */
export async function fetchRoadRoute(
  waypoints: { name: string; lng: number; lat: number }[]
): Promise<RoadRouteResult> {
  if (waypoints.length < 2) {
    return {
      coordinates: waypoints.map((w) => [w.lng, w.lat]),
      distanceKm: 0,
      durationMinutes: 0,
      isFallback: true,
      legs: [],
    };
  }

  const coordsString = waypoints.map((w) => `${w.lng},${w.lat}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson&steps=false`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn("[OSRM] Service error status:", response.status);
      return buildFallbackRoute(waypoints);
    }

    const data = await response.json();
    if (!data.routes || data.routes.length === 0) {
      return buildFallbackRoute(waypoints);
    }

    const route = data.routes[0];
    const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
    const durationMinutes = Math.round(route.duration / 60);

    const legs = (route.legs || []).map((l: any, idx: number) => ({
      fromName: waypoints[idx]?.name || `Stop ${idx}`,
      toName: waypoints[idx + 1]?.name || `Stop ${idx + 1}`,
      distanceKm: Math.round((l.distance / 1000) * 10) / 10,
      durationMinutes: Math.round(l.duration / 60),
    }));

    return {
      coordinates: route.geometry.coordinates as [number, number][],
      distanceKm,
      durationMinutes,
      isFallback: false,
      legs,
    };
  } catch (err) {
    console.warn("[OSRM] Request failed or timed out. Using high-fidelity Ranchi road fallback.", err);
    return buildFallbackRoute(waypoints);
  }
}

/**
 * Query OSRM Distance & Duration Matrix Table for locations
 */
export async function fetchRoadTable(
  locations: { lng: number; lat: number }[]
): Promise<{ distancesKm: number[][]; durationsMinutes: number[][]; isFallback: boolean }> {
  const coordsString = locations.map((l) => `${l.lng},${l.lat}`).join(";");
  const url = `https://router.project-osrm.org/table/v1/driving/${coordsString}?annotations=distance,duration`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data.distances && data.durations) {
        return {
          distancesKm: data.distances.map((row: number[]) =>
            row.map((meters) => Math.round((meters / 1000) * 10) / 10)
          ),
          durationsMinutes: data.durations.map((row: number[]) =>
            row.map((seconds) => Math.round(seconds / 60))
          ),
          isFallback: false,
        };
      }
    }
  } catch (e) {
    console.warn("[OSRM Table] Fallback triggered", e);
  }

  // Fallback Haversine table with 1.28 circuity
  const n = locations.length;
  const distMatrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const durMatrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const l1 = locations[i];
      const l2 = locations[j];
      const dLat = (l2.lat - l1.lat) * (Math.PI / 180);
      const dLng = (l2.lng - l1.lng) * (Math.PI / 180);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(l1.lat * (Math.PI / 180)) *
          Math.cos(l2.lat * (Math.PI / 180)) *
          Math.sin(dLng / 2) ** 2;
      const d = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.28;
      distMatrix[i][j] = Math.round(d * 10) / 10;
      durMatrix[i][j] = Math.round((d / 38) * 60);
    }
  }

  return {
    distancesKm: distMatrix,
    durationsMinutes: durMatrix,
    isFallback: true,
  };
}
