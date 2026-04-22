import json
import certifi
import ssl

import geopy.geocoders
from geopy.geocoders import Nominatim
from geopy.exc import GeocoderServiceError, GeocoderTimedOut, GeocoderUnavailable

from db.cache import safe_cache_get, safe_cache_set

ctx = ssl.create_default_context(cafile=certifi.where())
geopy.geocoders.options.default_ssl_context = ctx
GEOCODE_TTL_SECONDS = 86_400


def _build_cache_key(street: str, house: str, zip_code: str, city: str) -> str:
    parts = [street, house, zip_code, city]
    normalized = [part.strip().lower().replace(" ", "_") for part in parts]
    return f"geocode:{':'.join(normalized)}"


def geocode_address(street: str, house: str, zip_code: str, city: str):
    cache_key = _build_cache_key(street, house, zip_code, city)
    cached = safe_cache_get(cache_key)
    if cached:
        try:
            payload = json.loads(cached)
            return payload["lat"], payload["lon"]
        except (KeyError, TypeError, json.JSONDecodeError):
            pass

    geolocator = Nominatim(user_agent="geoapi", scheme="http")
    address = f"{street} {house}, {zip_code} {city}"
    try:
        location = geolocator.geocode(address)
    except (GeocoderServiceError, GeocoderTimedOut, GeocoderUnavailable):
        return None

    if location:
        safe_cache_set(
            cache_key,
            json.dumps({"lat": location.latitude, "lon": location.longitude}),
            GEOCODE_TTL_SECONDS,
        )
        return location.latitude, location.longitude
    return None
