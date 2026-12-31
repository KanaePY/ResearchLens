"""Pydantic schemas for manual side-by-side paper comparisons."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ComparisonStatus = Literal["draft", "completed"]


class ComparisonPaperNoteIn(BaseModel):
    paper_id: int
    objective_note: str | None = Field(default=None, max_length=1000)
    methodology_note: str | None = Field(default=None, max_length=1500)
    benchmark_note: str | None = Field(default=None, max_length=1000)
    limitation_note: str | None = Field(default=None, max_length=1000)


class ComparisonCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    collection_id: int
    paper_ids: list[int] = Field(min_length=2, max_length=5)
    shared_foundations: str | None = Field(default=None, max_length=2000)
    primary_divergence: str | None = Field(default=None, max_length=2000)
    notes: str | None = Field(default=None, max_length=2000)
    status: ComparisonStatus = "draft"
    paper_notes: list[ComparisonPaperNoteIn] | None = None

    @field_validator("title")
    @classmethod
    def strip_title(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("Comparison title cannot be empty.")
        return s

    @field_validator("paper_ids")
    @classmethod
    def unique_papers(cls, v: list[int]) -> list[int]:
        unique = list(dict.fromkeys(v))
        if len(unique) < 2 or len(unique) > 5:
            raise ValueError("Select between 2 and 5 unique papers to compare.")
        return unique


class ComparisonUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    collection_id: int | None = None
    paper_ids: list[int] | None = Field(default=None, min_length=2, max_length=5)
    shared_foundations: str | None = Field(default=None, max_length=2000)
    primary_divergence: str | None = Field(default=None, max_length=2000)
    notes: str | None = Field(default=None, max_length=2000)
    status: ComparisonStatus | None = None
    paper_notes: list[ComparisonPaperNoteIn] | None = None

    @field_validator("title")
    @classmethod
    def strip_title(cls, v: str | None) -> str | None:
        if v is None:
            return v
        s = v.strip()
        if not s:
            raise ValueError("Comparison title cannot be empty.")
        return s

    @field_validator("paper_ids")
    @classmethod
    def unique_papers(cls, v: list[int] | None) -> list[int] | None:
        if v is None:
            return v
        unique = list(dict.fromkeys(v))
        if len(unique) < 2 or len(unique) > 5:
            raise ValueError("Select between 2 and 5 unique papers to compare.")
        return unique


class ComparisonPaperOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    paper_id: int
    title: str
    authors: str
    year: int | None = None
    venue: str | None = None
    identifier: str | None = None
    objective_note: str | None = None
    methodology_note: str | None = None
    benchmark_note: str | None = None
    limitation_note: str | None = None


class ComparisonSummaryOut(BaseModel):
    id: int
    user_id: int
    collection_id: int
    collection_name: str
    title: str
    shared_foundations: str | None = None
    primary_divergence: str | None = None
    notes: str | None = None
    status: str
    paper_count: int
    paper_titles: list[str]
    created_at: datetime
    updated_at: datetime


class ComparisonDetailOut(ComparisonSummaryOut):
    papers: list[ComparisonPaperOut]
