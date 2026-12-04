import { Geometry } from "geojson";
import { LatLngExpression } from "leaflet";

export interface Address {
  street: string;
  house_number: string;
  zip_code: string;
  city: string;
}

export type FeatureType =
  | "green_spaces_dissolved"
  | "hospitals"
  | "kindergartens"
  | "educational_institutes"
  | "noise_levels"
  | "stations"
  | "restaurants"
  | "flood_risk_zones"
  | "shops"
  | "sports_activities";

export interface FeaturePointGeometry {
  type: "Point" | "Polygon" | "MultiPolygon";
  coordinates: LatLngExpression | LatLngExpression[];
}

type GreenSpace = {
  gruenart: string;
};

type Hospital = {
  name: string;
};

type Kindergarten = {
  name: string;
};

type EducationalInstitute = {
  name: string;
};

type Noise = {
  klasse: string;
};

type Station = {
  name: string;
  lines: string;
  lineshortcat: string;
};

type Restaurant = {
  name?: string;
  amenity?: string;
  cuisine?: string;
};

type FloodRiskZone = {
  nutzungstyp: number;
};

type Shop = {
  betrieb?: string;
  type?: string;
};

type SportsActivity = {
  typ: string;
  traegergruppe: string;
};

type FeatureTypes =
  | GreenSpace
  | Hospital
  | Kindergarten
  | EducationalInstitute
  | Noise
  | Station
  | Restaurant
  | FloodRiskZone
  | Shop
  | SportsActivity;

export type FeatureResult = {
  geometry: FeaturePointGeometry;
} & FeatureTypes;

export interface FeatureResultGroup {
  feature: FeatureType | string;
  results: FeatureResult[];
}

export interface FeatureResponse {
  street: string;
  house_number: string;
  zip_code: string;
  city: string;
  lat: number;
  long: number;
  results: FeatureResultGroup[];
}

export type GeoJsonGeometry = Geometry;

export interface AdminArea {
  id: number;
  name: string;
  admin_level?: number;
  geom?: GeoJsonGeometry;
}

export interface ServiceArea {
  id: number;
  name: string;
  admin_level?: number;
  source_ids: number[];
  source_names: string[];
  geom?: GeoJsonGeometry;
  created_at: string;
}

export interface ScoreFeatureRequest {
  name: FeatureType;
  search_radius: number;
}

export interface FeatureScoreResult {
  name: FeatureType;
  score: number;
  nearby_count: number;
  nearest_distance_m: number | null;
  weight: number;
}

export interface ScoreResponse {
  address: string;
  integration_score: number;
  feature_scores: FeatureScoreResult[];
  lat: number;
  long: number;
}

export interface PropertyScoreResult {
  gml_id: string;
  property_type: string;
  lat: number;
  lon: number;
  integration_score: number;
  feature_scores: FeatureScoreResult[];
  tier: "recommended" | "optional";
}

export interface SuggestionsResponse {
  recommended: PropertyScoreResult[];
  optional: PropertyScoreResult[];
}

export interface RecommendationBreakdown {
  feature: FeatureType;
  count: number;
  raw_score: number;
  weighted_score: number;
}

export interface RecommendationResponse {
  address: string;
  total_score: number;
  breakdown: RecommendationBreakdown[];
}

export interface City {
  id: number;
  name: string;
  state?: string;
  lat: number;
  lon: number;
}

export interface CityDataPoint extends City {
  value: number | string | null;
}

export interface ColumnInfo {
  name: string;
  label: string;
  type: "numeric" | "categorical";
}
