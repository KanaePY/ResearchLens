"""Comparison and ComparisonPaper association models."""

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Comparison(Base):
    __tablename__ = "comparisons"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    collection_id: Mapped[int] = mapped_column(
        ForeignKey("collections.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    shared_foundations: Mapped[str | None] = mapped_column(Text, default=None)
    primary_divergence: Mapped[str | None] = mapped_column(Text, default=None)
    notes: Mapped[str | None] = mapped_column(Text, default=None)
    status: Mapped[str] = mapped_column(String(20), default="draft", nullable=False)  # draft | completed
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    owner = relationship("User", back_populates="comparisons")
    collection = relationship("Collection", back_populates="comparisons")
    paper_links = relationship("ComparisonPaper", back_populates="comparison", cascade="all, delete-orphan")


class ComparisonPaper(Base):
    __tablename__ = "comparison_papers"
    __table_args__ = (UniqueConstraint("comparison_id", "paper_id", name="uq_comparison_paper"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    comparison_id: Mapped[int] = mapped_column(
        ForeignKey("comparisons.id", ondelete="CASCADE"), index=True, nullable=False
    )
    paper_id: Mapped[int] = mapped_column(ForeignKey("papers.id", ondelete="CASCADE"), index=True, nullable=False)
    objective_note: Mapped[str | None] = mapped_column(Text, default=None)
    methodology_note: Mapped[str | None] = mapped_column(Text, default=None)
    benchmark_note: Mapped[str | None] = mapped_column(Text, default=None)
    limitation_note: Mapped[str | None] = mapped_column(Text, default=None)

    comparison = relationship("Comparison", back_populates="paper_links")
    paper = relationship("Paper", back_populates="comparison_links")
