"""Pydantic schemas for research papers and PDF metadata."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

PaperStatus = Literal["queued", "processing", "indexed", "failed"]


class PaperUpdate(BaseModel):
    collection_id: int | None = None
    title: str | None = Field(default=None, min_length=1, max_length=300)
    authors: str | None = Field(default=None, max_length=400)
    year: int | None = Field(default=None, ge=1900, le=2100)
    venue: str | None = Field(default=None, max_length=150)
    identifier: str | None = Field(default=None, max_length=120)
    summary_note: str | None = Field(default=None, max_length=2000)
    status: PaperStatus | None = None

    @field_validator("title")
    @classmethod
    def strip_title(cls, v: str | None) -> str | None:
        if v is None:
            return v
        s = v.strip()
        if not s:
            raise ValueError("Paper title cannot be empty.")
        return s


class PaperOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    collection_id: int
    collection_name: str
    user_id: int
    title: str
    authors: str
    year: int | None = None
    venue: str | None = None
    identifier: str | None = None
    summary_note: str | None = None
    original_filename: str | None = None
    file_size_bytes: int | None = None
    has_file: bool = False
    page_count: int | None = None
    status: str
    failure_reason: str | None = None
    created_at: datetime
    updated_at: datetime
