from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class AdminAreaDTO(BaseModel):
    id: int
    name: str
    admin_level: Optional[int]
    geom: Optional[Dict] = None


class AdminAreaSearchResponse(BaseModel):
    results: List[AdminAreaDTO]


class ServiceAreaDTO(BaseModel):
    id: int
    name: str
    admin_level: Optional[int]
    source_ids: List[int]
    source_names: List[str] = Field(default_factory=list)
    geom: Optional[Dict] = None
    created_at: datetime


class MergeServiceAreaRequest(BaseModel):
    name: str = Field(min_length=1)
    ids: List[int] = Field(min_length=1)
