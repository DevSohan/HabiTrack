from typing import Optional, List, Literal

from utils.geocode_address import geocode_address

from services.query_helpers import make_nearby_query, query_nearby_async
from models.get_feature_dto import EducationalInstituteDTO, FeatureQuery, FeatureResultResponseList, FloodRiskZoneDTO, ShopsDTO, SportsActivitiesDTO, StationDTO, GreenSpaceDTO, HospitalDTO, KindergartenDTO, NoiseDTO, RestaurantDTO, FeatureResultResponse

async def query_features_by_address_async(
    street: str,
    house_number: str,
    zip_code: str,
    city: str,
    features: List[FeatureQuery],
) -> Optional[FeatureResultResponse]:

    coords = geocode_address(street, house_number, zip_code, city)
    if not coords:
        return None

    lat, lon = coords
    point_wkt = f"SRID=4326;POINT({lon} {lat})"

    column_map = {
        "green_spaces_dissolved": ["gruenart"],
        "hospitals": ["name"],
        "kindergartens": ["name"],
        "educational_institutes": ["name"],
        "noise_levels": ["klasse"],
        "stations": ["name", "lines", "lineshortcat"],
        "restaurants": ["name", "amenity", "cuisine"],
        "flood_risk_zones": ["nutzungstyp"],
        "shops": ["betrieb", "type"],
        "sports_activities": ["typ", "traegergruppe"],
    }

    feature_results: List[FeatureResultResponseList] = []

    for feature in features:
        feature_name = feature.name
        search_radius = feature.search_radius

        if feature_name not in column_map:
            continue

        sql = make_nearby_query(
            feature_name,
            column_map[feature_name],
            search_radius
        )
        rows = await query_nearby_async(sql, point_wkt)

        # ---- row → DTO mapping ----
        if feature_name == "green_spaces_dissolved":
            items = [
                GreenSpaceDTO(gruenart=row[0], geometry=row[1])
                for row in rows if row[0] is not None
            ]
        elif feature_name == "hospitals":
            items = [HospitalDTO(name=row[0], geometry=row[1]) for row in rows]
        elif feature_name == "kindergartens":
            items = [KindergartenDTO(name=row[0], geometry=row[1]) for row in rows]
        elif feature_name == "educational_institutes":
            items = [EducationalInstituteDTO(name=row[0], geometry=row[1]) for row in rows]
        elif feature_name == "noise_levels":
            items = [NoiseDTO(klasse=row[0], geometry=row[1]) for row in rows]
        elif feature_name == "stations":
            items = [
                StationDTO(name=row[0], lines=row[1], lineshortcat=row[2], geometry=row[3])
                for row in rows
            ]
        elif feature_name == "restaurants":
            items = [
                RestaurantDTO(name=row[0], amenity=row[1], cuisine=row[2], geometry=row[3])
                for row in rows
            ]
        elif feature_name == "flood_risk_zones":
            items = [FloodRiskZoneDTO(nutzungstyp=row[0], geometry=row[1]) for row in rows]
        elif feature_name == "shops":
            items = [ShopsDTO(betrieb=row[0], type=row[1], geometry=row[2]) for row in rows]
        elif feature_name == "sports_activities":
            items = [
                SportsActivitiesDTO(typ=row[0], traegergruppe=row[1], geometry=row[2])
                for row in rows
            ]
        else:
            items = []

        feature_results.append(
            FeatureResultResponseList(
                feature=feature_name,
                results=items
            )
        )

    return FeatureResultResponse(
        street=street,
        house_number=house_number,
        zip_code=zip_code,
        city=city,
        lat=lat,
        long=lon,
        results=feature_results
    )
