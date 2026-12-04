export interface BasemapConfig {
  name: string;
  url: string;
  attribution: string;
  subdomains?: string | string[];
  maxZoom?: number;
}

export const BASEMAPS: BasemapConfig[] = [
  {
    name: "Google Maps",
    url: "https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",
    attribution: "&copy; Google Maps",
    subdomains: ["0", "1", "2", "3"],
    maxZoom: 20,
  },
  {
    name: "Google Satellite",
    url: "https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
    attribution: "&copy; Google Maps",
    subdomains: ["0", "1", "2", "3"],
    maxZoom: 20,
  },
  {
    name: "Google Hybrid",
    url: "https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
    attribution: "&copy; Google Maps",
    subdomains: ["0", "1", "2", "3"],
    maxZoom: 20,
  },
  {
    name: "OpenStreetMap",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
  },
  {
    name: "Carto Voyager",
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
    maxZoom: 19,
  },
];
