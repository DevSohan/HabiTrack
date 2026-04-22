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
  admin_level: number;
  geom?: GeoJsonGeometry;
}

export interface ServiceArea {
  id: number;
  name: string;
  admin_level?: number;
  source_ids: number[];
  geom?: GeoJsonGeometry;
  created_at: string;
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
