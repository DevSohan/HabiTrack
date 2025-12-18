from typing import List, Union, Optional, Dict
from pydantic import BaseModel

"""
Table in postgres:
- green_spaces_dissolved ✅
- hospitals ✅
- kindergartens ✅
- noise_levels ✅
- stations ✅
- restaurants ✅
- administrative_bouldaries (for querying the administrative levels, different use cases)
- buffer_zones (for using MADA analysis, currently have stations and hospitals)
- educational_institutes ✅
- flood_risk_zones ✅
- properties
- shops ✅
- sports_activities
"""

class GreenSpaceDTO(BaseModel):
    gruenart: str
    geometry: Dict


class HospitalDTO(BaseModel):
    name: str
    geometry: Dict

class KindergartenDTO(BaseModel):
    name: str
    geometry: Dict

class EducationalInstituteDTO(BaseModel):
    name: str
    geometry: Dict

class NoiseDTO(BaseModel):
    klasse: str
    geometry: Dict

class StationDTO(BaseModel):
    name: str
    lines: str
    lineshortcat: str
    geometry: Dict

class RestaurantDTO(BaseModel):
    name: Optional[str]
    amenity: Optional[str]
    cuisine: Optional[str]
    geometry: Dict


class RestaurantDTO(BaseModel):
    name: Optional[str]
    amenity: Optional[str]
    cuisine: Optional[str]
    geometry: Dict

class FloodRiskZoneDTO(BaseModel):
    nutzungstyp: int
    geometry: Dict

class ShopsDTO(BaseModel):
    betrieb: Optional[str] 
    type: Optional[str] 
    geometry: Dict

class SportsActivitiesDTO(BaseModel):
    typ: str
    traegergruppe: str
    geometry: Dict

class FeatureQuery(BaseModel):
    name: str
    search_radius: int

FeatureResultItem = Union[
    GreenSpaceDTO,
    HospitalDTO,
    KindergartenDTO,
    EducationalInstituteDTO,
    NoiseDTO,
    StationDTO,
    RestaurantDTO,
    FloodRiskZoneDTO,
    ShopsDTO,
    SportsActivitiesDTO
]

class FeatureResultResponseList(BaseModel):
    feature: str
    results: List[FeatureResultItem]


class FeatureResultResponse(BaseModel):
    street: str
    house_number: str
    zip_code: str
    city: str
    lat: float
    long: float
    results: List[FeatureResultResponseList]


