export interface User {
  id: number;
  full_name: string;
  email: string;
  role: string;
  organization: string;
  preferred_region: string;
  preferred_unit: string;
  created_at: string;
}

export interface Setbacks {
  front_ft: number;
  rear_ft: number;
  left_ft: number;
  right_ft: number;
}

export interface ProjectRequirements {
  project_name: string;
  location: string;
  plot_area_value: number;
  plot_area_unit: "sqft" | "sqm" | "guntha" | "acres";
  plot_width_ft: number;
  plot_depth_ft: number;
  plot_shape: "Rectangular" | "Square" | "Corner Plot" | "Irregular";
  road_facing: "North" | "South" | "East" | "West" | "North-East" | "North-West" | "South-East" | "South-West";
  building_orientation: "North" | "South" | "East" | "West";
  setbacks: Setbacks;
  building_type: "Villa" | "Bungalow" | "Independent House";
  floors: "G" | "G+1" | "G+2";
  bedrooms: number;
  bathrooms: number;
  kitchen: number;
  living_room: number;
  dining_area: number;
  balcony: number;
  parking: number;
  staircase: boolean;
  utility_area: boolean;
  design_style: "Contemporary" | "Modern" | "Traditional Indian" | "Minimalist" | "Luxury";
  additional_notes: string;
  regional_tier: "Metro Tier-1" | "Pune / Tier-1" | "Tier-2 City" | "Semi-Urban";
}

export interface Opening {
  id: string;
  type: "door" | "window";
  wall: "north" | "south" | "east" | "west";
  offset_ft: number;
  width_ft: number;
}

export interface RoomNode {
  id: string;
  name: string;
  room_type: string;
  floor: number;
  x: number;
  y: number;
  width: number;
  height: number;
  area_sqft: number;
  openings: Opening[];
}

export interface FloorPlanData {
  is_preliminary_concept: boolean;
  disclaimer: string;
  plot_width_ft: number;
  plot_depth_ft: number;
  setbacks: Setbacks;
  road_facing: string;
  floors_count: number;
  total_built_up_sqft: number;
  ground_coverage_pct: number;
  rooms: RoomNode[];
}

export interface ValidationIssue {
  severity: "green" | "yellow" | "red";
  code: string;
  message: string;
  room_id?: string | null;
  floor?: number | null;
}

export interface ValidationResult {
  status: "Validated" | "Warning" | "Geometry Issue";
  overall_color: "green" | "yellow" | "red";
  passed_checks: number;
  warning_count: number;
  error_count: number;
  issues: ValidationIssue[];
}

export interface MEPNode {
  id: string;
  type: string;
  label: string;
  floor: number;
  x: number;
  y: number;
}

export interface MEPRoute {
  id: string;
  floor: number;
  points: number[][];
}

export interface MEPData {
  is_preliminary: boolean;
  disclaimer: string;
  electrical: { color: string; nodes: MEPNode[]; routes: MEPRoute[] };
  water_supply: { color: string; nodes: MEPNode[]; routes: MEPRoute[] };
  drainage: { color: string; nodes: MEPNode[]; routes: MEPRoute[] };
  clashes: { severity: string; message: string }[];
}

export interface MaterialItem {
  id: string;
  name: string;
  category: string;
  description: string;
  price_per_unit: number;
  unit: string;
  color_hex: string;
  roughness: number;
  embodied_carbon_factor: number;
}

export interface BOQItem {
  id: string;
  category: string;
  group: string;
  description: string;
  quantity: number;
  unit: string;
  rate: number;
  total_amount: number;
}

export interface BOQData {
  is_indicative: boolean;
  disclaimer: string;
  regional_tier: string;
  items: BOQItem[];
  summary: {
    civil_construction_cost: number;
    mep_cost: number;
    finishing_cost: number;
    material_cost: number;
    labour_cost: number;
    subtotal: number;
    contingency_7pct: number;
    estimated_overall_cost: number;
    estimate_range_low: number;
    estimate_range_high: number;
  };
}

export interface SustainabilityData {
  is_preliminary: boolean;
  disclaimer: string;
  overall_score: number;
  water: {
    occupants_estimated: number;
    daily_consumption_liters: number;
    annual_consumption_liters: number;
    rainwater_harvesting_potential_liters: number;
    recommended_storage_liters: number;
    score: number;
  };
  energy: {
    estimated_monthly_kwh: number;
    rooftop_solar_capacity_kw: number;
    estimated_solar_generation_kwh: number;
    solar_offset_pct: number;
    daylight_ventilation_score: number;
    score: number;
  };
  environment: {
    embodied_carbon_tons_co2e: number;
    material_carbon_factor: number;
    score: number;
  };
  accessibility: {
    checks: { item: string; passed: boolean }[];
    score: number;
  };
  recommendations: string[];
}

export interface Project {
  id: number;
  user_id: number;
  name: string;
  location: string;
  building_type: string;
  floors: string;
  configuration: string;
  design_style: string;
  status: string;
  plot_area_input: number;
  plot_unit: string;
  plot_area_sqft: number;
  plot_width_ft: number;
  plot_depth_ft: number;
  estimated_cost_inr: number;
  sustainability_score: number;
  requirements_json: ProjectRequirements;
  floor_plan_json: FloorPlanData;
  validation_json: ValidationResult;
  mep_json: MEPData;
  materials_json: Record<string, MaterialItem>;
  boq_json: BOQData;
  sustainability_json: SustainabilityData;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardSummary {
  total_projects: number;
  draft_projects: number;
  completed_assessments: number;
  estimated_total_cost_inr: number;
  recent_projects: Project[];
  recent_activity: {
    id: number;
    action: string;
    detail: string;
    project_id: number | null;
    created_at: string;
  }[];
}
