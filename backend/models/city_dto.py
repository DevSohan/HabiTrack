from typing import List, Optional, Union

from pydantic import BaseModel


class CityDTO(BaseModel):
    id: int
    objid: str
    name: str
    lat: float
    lon: float


class CityDataDTO(BaseModel):
    id: int
    name: str
    lat: float
    lon: float
    value: Optional[Union[int, float, str]]


class ColumnInfoDTO(BaseModel):
    name: str
    label: str
    type: str


class CitySearchResponse(BaseModel):
    results: List[CityDTO]


class CityDataResponse(BaseModel):
    column: ColumnInfoDTO
    results: List[CityDataDTO]
