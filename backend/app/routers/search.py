"""Search and filter endpoint across papers in the user's accessible library."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db import get_db
from app.models.collection import Collection
from app.models.paper import Paper
from app.models.user import User

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("")
def search_papers(
    q: str = Query(default="", max_length=200),
    collection_id: int | None = Query(default=None),
    status: str | None = Query(default=None),
    year: int | None = Query(default=None),
    sort: str = Query(default="newest"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Paper, Collection.name.label("collection_name")).join(
        Collection, Paper.collection_id == Collection.id
    )
    if user.role != "admin":
        stmt = stmt.where(Paper.user_id == user.id)

    keyword = q.strip()
    if keyword:
        pattern = f"%{keyword}%"
        stmt = stmt.where(
            or_(
                Paper.title.ilike(pattern),
                Paper.authors.ilike(pattern),
                Paper.identifier.ilike(pattern),
                Paper.venue.ilike(pattern),
                Paper.summary_note.ilike(pattern),
            )
        )

    if collection_id is not None:
        stmt = stmt.where(Paper.collection_id == collection_id)
    if status and status.lower() != "all":
        stmt = stmt.where(Paper.status == status.lower())
    if year is not None:
        stmt = stmt.where(Paper.year == year)

    if sort == "title":
        stmt = stmt.order_by(Paper.title.asc())
    elif sort == "year_desc":
        stmt = stmt.order_by(Paper.year.desc().nulls_last(), Paper.id.desc())
    elif sort == "year_asc":
        stmt = stmt.order_by(Paper.year.asc().nulls_last(), Paper.id.asc())
    else:
        stmt = stmt.order_by(Paper.created_at.desc(), Paper.id.desc())

    rows = db.execute(stmt).all()

    years_stmt = select(Paper.year).where(Paper.year.is_not(None)).distinct().order_by(Paper.year.desc())
    if user.role != "admin":
        years_stmt = years_stmt.where(Paper.user_id == user.id)
    available_years = [y for y in db.scalars(years_stmt).all() if y is not None]

    return {
        "total": len(rows),
        "available_years": available_years,
        "items": [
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
                "page_count": p.page_count,
                "status": p.status,
                "original_filename": p.original_filename,
                "created_at": p.created_at,
            }
            for p, col_name in rows
        ],
    }
