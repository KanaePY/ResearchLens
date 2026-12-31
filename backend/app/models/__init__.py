"""Import all models so Base.metadata.create_all registers every table."""

from app.models.collection import Collection
from app.models.comparison import Comparison, ComparisonPaper
from app.models.paper import Paper, PaperNote, ProcessingJob
from app.models.user import User

__all__ = [
    "User",
    "Collection",
    "Paper",
    "PaperNote",
    "ProcessingJob",
    "Comparison",
    "ComparisonPaper",
]
