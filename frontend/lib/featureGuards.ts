import type { FeatureResult } from '@/types';

export function hasName(f: FeatureResult): f is FeatureResult & { name: string } {
  return 'name' in f && typeof f.name === 'string';
}

export function hasKlasse(f: FeatureResult): f is FeatureResult & { klasse: string } {
  return 'klasse' in f && typeof f.klasse === 'string';
}

export function hasGruenart(f: FeatureResult): f is FeatureResult & { gruenart: string } {
  return 'gruenart' in f && typeof f.gruenart === 'string';
}

export function hasAmenity(f: FeatureResult): f is FeatureResult & { amenity: string } {
  return 'amenity' in f && typeof f.amenity === 'string';
}

export function hasCuisine(f: FeatureResult): f is FeatureResult & { cuisine: string } {
  return 'cuisine' in f && typeof f.cuisine === 'string';
}

export function hasBetrieb(f: FeatureResult): f is FeatureResult & { betrieb: string } {
  return 'betrieb' in f && typeof f.betrieb === 'string';
}

export function hasTyp(f: FeatureResult): f is FeatureResult & { typ: string } {
  return 'typ' in f && typeof f.typ === 'string';
}
