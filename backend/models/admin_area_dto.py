from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel


class AdminAreaDTO(BaseModel):
    id: int
    name: str
    admin_level: int
    geom: Optional[Dict] = None


class AdminAreaSearchResponse(BaseModel):
    results: List[AdminAreaDTO]


class ServiceAreaDTO(BaseModel):
    id: int
    name: str
    admin_level: Optional[int]
    source_ids: List[int]
    geom: Optional[Dict] = None
    created_at: datetime


class MergeServiceAreaRequest(BaseModel):
    name: str
    admin_level: Optional[int] = None
    ids: List[int]
