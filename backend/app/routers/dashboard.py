"""Dashboard summary endpoint — real database counts only."""

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db import get_db
from app.models.collection import Collection
from app.models.comparison import Comparison
from app.models.paper import Paper, PaperNote
from app.models.user import User

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def get_dashboard(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    is_admin = user.role == "admin"

    p_filter = [] if is_admin else [Paper.user_id == user.id]
    c_filter = [] if is_admin else [Collection.user_id == user.id]
    cmp_filter = [] if is_admin else [Comparison.user_id == user.id]
    note_filter = [] if is_admin else [PaperNote.user_id == user.id]

    total_papers = db.scalar(select(func.count(Paper.id)).where(*p_filter)) or 0
    total_collections = db.scalar(select(func.count(Collection.id)).where(*c_filter)) or 0
    total_comparisons = db.scalar(select(func.count(Comparison.id)).where(*cmp_filter)) or 0
    total_notes = db.scalar(select(func.count(PaperNote.id)).where(*note_filter)) or 0

    status_rows = db.execute(
        select(Paper.status, func.count(Paper.id)).where(*p_filter).group_by(Paper.status)
    ).all()
    papers_by_status = {s: c for s, c in status_rows}

    recent_stmt = (
        select(Paper, Collection.name.label("collection_name"))
        .join(Collection, Paper.collection_id == Collection.id)
        .where(*p_filter)
        .order_by(Paper.created_at.desc(), Paper.id.desc())
        .limit(6)
    )
    recent_papers = [
        {
            "id": p.id,
            "collection_id": p.collection_id,
            "collection_name": col_name,
            "title": p.title,
            "authors": p.authors,
            "year": p.year,
            "venue": p.venue,
            "identifier": p.identifier,
            "summary_note": p.summary_note,
            "status": p.status,
            "created_at": p.created_at,
        }
        for p, col_name in db.execute(recent_stmt).all()
    ]

    col_stmt = (
        select(Collection)
        .where(*c_filter)
        .order_by(Collection.updated_at.desc(), Collection.id.desc())
        .limit(4)
    )
    top_collections = []
    for col in db.scalars(col_stmt).all():
        top_collections.append(
            {
                "id": col.id,
                "name": col.name,
                "description": col.description,
                "field_tag": col.field_tag,
                "paper_count": db.scalar(select(func.count(Paper.id)).where(Paper.collection_id == col.id)) or 0,
                "comparison_count": (
                    db.scalar(select(func.count(Comparison.id)).where(Comparison.collection_id == col.id)) or 0
                ),
                "updated_at": col.updated_at,
            }
        )

    return {
        "scope": "all" if is_admin else "personal",
        "stats": {
            "total_papers": total_papers,
            "total_collections": total_collections,
            "total_comparisons": total_comparisons,
            "total_notes": total_notes,
            "indexed_papers": papers_by_status.get("indexed", 0),
            "processing_papers": papers_by_status.get("processing", 0) + papers_by_status.get("queued", 0),
            "failed_papers": papers_by_status.get("failed", 0),
        },
        "papers_by_status": papers_by_status,
        "recent_papers": recent_papers,
        "collections": top_collections,
    }
