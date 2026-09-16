export type LocationType = "depot" | "farm" | "mandi";

export type AgriLocation = {
  id: string;
  name: string;
  type: LocationType;
  latitude: number;
  longitude: number;
  quantity_kg: number;
  commodity: string;
  contact?: string;
  village?: string;
};

export type PerishabilityTier = "HIGH" | "MEDIUM" | "LOW";

export type TripStatus = "IDLE" | "IN_TRANSIT" | "PAUSED" | "DISRUPTED" | "COMPLETED";

export type TruckState = {
  id: string;
  name: string;
  capacity_kg: number;
  current_load_kg: number;
  commodity: string;
  perishability: PerishabilityTier;
  cost_per_km: number;
  product_value_per_kg: number;
  delivery_deadline: string;
};

export type TripTelemetry = {
  status: TripStatus;
  current_lat: number;
  current_lng: number;
  bearing: number;
  progress_pct: number;
  elapsed_seconds: number;
  total_distance_km: number;
  remaining_distance_km: number;
  eta_time: string;
  current_stop_index: number;
  completed_stop_ids: string[];
  next_stop_name: string;
  current_load_kg: number;
  pickup_notifications: string[];
  transport_cost: number;
  expected_wastage_kg: number;
  expected_wastage_cost: number;
  late_penalty: number;
  fixed_vehicle_cost: number;
  total_economic_cost: number;
  deadline_met: boolean;
};

export type RouteConceptSummary = {
  name: string;
  distance_km: number;
  travel_time_hours: number;
  transport_cost: number;
  expected_wastage_kg: number;
  expected_wastage_cost: number;
  late_penalty: number;
  fixed_vehicle_cost: number;
  total_economic_cost: number;
};

export type RouteComparisonState = {
  shortest_route: RouteConceptSummary;
  economic_route: RouteConceptSummary;
  cost_savings_inr: number;
  wastage_savings_kg: number;
  recommendation: string;
};

export type DisruptionEvent = {
  active: boolean;
  type: "ROAD_BLOCK" | "TRAFFIC_JAM" | "WEATHER";
  title: string;
  description: string;
  disrupted_at_seconds: number;
  frozen_lat: number;
  frozen_lng: number;
  frozen_load_kg: number;
  completed_stops: string[];
  old_route_geometry?: [number, number][];
  re_routed: boolean;
  re_route_count: number;
};
