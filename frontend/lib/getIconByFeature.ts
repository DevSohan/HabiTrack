// lib/icons.ts
import L from 'leaflet';
export const base = { iconSize: [42, 42] as [number, number] };

export const greenSpaceIcon   = new L.Icon({ iconUrl: '/features/green-space.png',  ...base });
export const hospitalIcon     = new L.Icon({ iconUrl: '/features/hospital.png',     ...base });
export const kindergartenIcon = new L.Icon({ iconUrl: '/features/kindergarten.png', ...base });
export const noiseIcon        = new L.Icon({ iconUrl: '/features/noise.png',        ...base });
export const stationIcon      = new L.Icon({ iconUrl: '/features/station.png',      ...base });
export const restaurantIcon   = new L.Icon({ iconUrl: '/features/restaurant.png',   ...base });
export const schoolIcon       = new L.Icon({ iconUrl: '/features/educational-institutes.png', ...base });
export const shopIcon         = new L.Icon({ iconUrl: '/features/shop.png',         ...base });
export const sportsIcon       = new L.Icon({ iconUrl: '/features/sports.png',       ...base });
export const floodIcon        = new L.Icon({ iconUrl: '/features/flood.png',        ...base });
export const homeIcon         = new L.Icon({ iconUrl: '/features/home.png',         ...base });
export const defaultIcon      = new L.Icon({ iconUrl: '/features/default.png',      ...base });

import { getStationIcon } from '@/lib/getStationIconByLines';

// New: allow passing station lines
export function getIconByFeature(
  featureType: string,
  opts?: { lines?: string | string[] }
) {
  if (featureType === 'stations' && opts?.lines) {
    return getStationIcon(opts.lines);
  }
  switch (featureType) {
    case 'green_spaces':
    case 'green_spaces_dissolved':
      return greenSpaceIcon;
    case 'hospitals':     return hospitalIcon;
    case 'kindergartens': return kindergartenIcon;
    case 'educational_institutes': return schoolIcon;
    case 'noise_level':
    case 'noise_levels':
      return noiseIcon;
    case 'stations':      return stationIcon; // fallback if no lines provided
    case 'restaurants':   return restaurantIcon;
    case 'shops':         return shopIcon;
    case 'sports_activities': return sportsIcon;
    case 'flood_risk_zones': return floodIcon;
    case 'home':          return homeIcon;
    default:              return defaultIcon;
  }
}
