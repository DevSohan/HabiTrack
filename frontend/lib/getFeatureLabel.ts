import { FeatureResult } from "@/types";
import {
  hasAmenity,
  hasBetrieb,
  hasCuisine,
  hasGruenart,
  hasKlasse,
  hasName,
  hasTyp,
} from "./featureGuards";

export function getFeatureLabel(f: FeatureResult): string {
  if (hasName(f)) return f.name;
  if (hasKlasse(f)) return f.klasse;
  if (hasGruenart(f)) return f.gruenart;
  if (hasTyp(f)) return f.typ;
  if (hasBetrieb(f)) return f.betrieb;
  if (hasAmenity(f)) return f.amenity;
  if (hasCuisine(f)) return f.cuisine;
  if ("nutzungstyp" in f) return "Flood Risk Zone";
  return "Unknown";
}
