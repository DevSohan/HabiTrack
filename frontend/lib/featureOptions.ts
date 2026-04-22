import { FeatureType } from "@/types";

export const FEATURE_OPTIONS: Array<{ id: FeatureType; label: string }> = [
  { id: "hospitals", label: "Hospitals" },
  { id: "kindergartens", label: "Kindergartens" },
  { id: "educational_institutes", label: "Schools" },
  { id: "stations", label: "Transit Stations" },
  { id: "restaurants", label: "Restaurants" },
  { id: "shops", label: "Shops" },
  { id: "sports_activities", label: "Sports" },
  { id: "green_spaces_dissolved", label: "Green Spaces" },
  { id: "noise_levels", label: "Noise Levels" },
  { id: "flood_risk_zones", label: "Flood Risk Zones" },
];

export const FEATURE_LABELS: Record<FeatureType, string> = FEATURE_OPTIONS.reduce(
  (acc, option) => {
    acc[option.id] = option.label;
    return acc;
  },
  {} as Record<FeatureType, string>,
);
