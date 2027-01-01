"""Manual Paper Comparisons CRUD routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db import get_db
from app.models.collection import Collection
from app.models.comparison import Comparison, ComparisonPaper
from app.models.paper import Paper
from app.models.user import User
from app.schemas.comparison import (
    ComparisonCreate,
    ComparisonDetailOut,
    ComparisonPaperNoteIn,
    ComparisonPaperOut,
    ComparisonSummaryOut,
    ComparisonUpdate,
)

router = APIRouter(prefix="/api/comparisons", tags=["comparisons"])


def _get_accessible_comparison(db: Session, comparison_id: int, user: User) -> tuple[Comparison, str]:
    row = db.execute(
        select(Comparison, Collection.name)
        .join(Collection, Comparison.collection_id == Collection.id)
        .where(Comparison.id == comparison_id)
    ).first()
    if not row:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comparison not found.")
    comp, col_name = row
    if user.role != "admin" and comp.user_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have access to this comparison.")
    return comp, col_name


def _validate_collection(db: Session, collection_id: int, user: User) -> Collection:
    col = db.get(Collection, collection_id)
    if not col:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Collection not found.")
    if user.role != "admin" and col.user_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have access to that collection.")
    return col


def _validate_papers(db: Session, paper_ids: list[int], user: User) -> list[Paper]:
    rows = db.scalars(select(Paper).where(Paper.id.in_(paper_ids))).all()
    by_id = {p.id: p for p in rows}
    ordered: list[Paper] = []
    for pid in paper_ids:
        paper = by_id.get(pid)
        if not paper:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Paper #{pid} was not found.")
        if user.role != "admin" and paper.user_id != user.id:
            raise HTTPException(status.HTTP_403_FORBIDDEN, f"You do not have access to paper #{pid}.")
        ordered.append(paper)
    return ordered


def _serialize_detail(db: Session, comp: Comparison, col_name: str) -> ComparisonDetailOut:
    link_rows = db.execute(
        select(ComparisonPaper, Paper)
        .join(Paper, ComparisonPaper.paper_id == Paper.id)
        .where(ComparisonPaper.comparison_id == comp.id)
        .order_by(ComparisonPaper.id.asc())
    ).all()
    papers_out = [
        ComparisonPaperOut(
            paper_id=p.id,
            title=p.title,
            authors=p.authors,
            year=p.year,
            venue=p.venue,
            identifier=p.identifier,
            objective_note=link.objective_note,
            methodology_note=link.methodology_note,
            benchmark_note=link.benchmark_note,
            limitation_note=link.limitation_note,
        )
        for link, p in link_rows
    ]
    return ComparisonDetailOut(
        id=comp.id,
        user_id=comp.user_id,
        collection_id=comp.collection_id,
        collection_name=col_name,
        title=comp.title,
        shared_foundations=comp.shared_foundations,
        primary_divergence=comp.primary_divergence,
        notes=comp.notes,
        status=comp.status,
        paper_count=len(papers_out),
        paper_titles=[p.title for p in papers_out],
        created_at=comp.created_at,
        updated_at=comp.updated_at,
        papers=papers_out,
    )


def _sync_paper_links(
    db: Session,
    comp: Comparison,
    papers: list[Paper],
    paper_notes: list[ComparisonPaperNoteIn] | None,
) -> None:
    notes_by_pid = {n.paper_id: n for n in (paper_notes or [])}
    existing = db.scalars(
        select(ComparisonPaper).where(ComparisonPaper.comparison_id == comp.id)
    ).all()
    for link in existing:
        db.delete(link)
    db.flush()

    for p in papers:
        note = notes_by_pid.get(p.id)
        db.add(
            ComparisonPaper(
                comparison_id=comp.id,
                paper_id=p.id,
                objective_note=(note.objective_note.strip() or None) if note and note.objective_note else None,
                methodology_note=(note.methodology_note.strip() or None) if note and note.methodology_note else (p.summary_note or None),
                benchmark_note=(note.benchmark_note.strip() or None) if note and note.benchmark_note else (f"{p.venue} ({p.year})" if p.venue and p.year else None),
                limitation_note=(note.limitation_note.strip() or None) if note and note.limitation_note else None,
            )
        )


@router.get("", response_model=list[ComparisonSummaryOut])
def list_comparisons(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Comparison, Collection.name)
        .join(Collection, Comparison.collection_id == Collection.id)
        .order_by(Comparison.updated_at.desc(), Comparison.id.desc())
    )
    if user.role != "admin":
        stmt = stmt.where(Comparison.user_id == user.id)

    results: list[ComparisonSummaryOut] = []
    for comp, col_name in db.execute(stmt).all():
        titles = db.scalars(
            select(Paper.title)
            .join(ComparisonPaper, ComparisonPaper.paper_id == Paper.id)
            .where(ComparisonPaper.comparison_id == comp.id)
            .order_by(ComparisonPaper.id.asc())
        ).all()
        results.append(
            ComparisonSummaryOut(
                id=comp.id,
                user_id=comp.user_id,
                collection_id=comp.collection_id,
                collection_name=col_name,
                title=comp.title,
                shared_foundations=comp.shared_foundations,
                primary_divergence=comp.primary_divergence,
                notes=comp.notes,
                status=comp.status,
                paper_count=len(titles),
                paper_titles=list(titles),
                created_at=comp.created_at,
                updated_at=comp.updated_at,
            )
        )
    return results


@router.get("/{comparison_id}", response_model=ComparisonDetailOut)
def get_comparison(
    comparison_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    comp, col_name = _get_accessible_comparison(db, comparison_id, user)
    return _serialize_detail(db, comp, col_name)


@router.post("", status_code=status.HTTP_201_CREATED, response_model=ComparisonDetailOut)
def create_comparison(
    body: ComparisonCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _validate_collection(db, body.collection_id, user)
    papers = _validate_papers(db, body.paper_ids, user)

    comp = Comparison(
        user_id=user.id,
        collection_id=col.id,
        title=body.title,
        shared_foundations=body.shared_foundations.strip() if body.shared_foundations else None,
        primary_divergence=body.primary_divergence.strip() if body.primary_divergence else None,
        notes=body.notes.strip() if body.notes else None,
        status=body.status,
    )
    db.add(comp)
    db.flush()

    _sync_paper_links(db, comp, papers, body.paper_notes)
    db.commit()
    db.refresh(comp)
    return _serialize_detail(db, comp, col.name)


@router.put("/{comparison_id}", response_model=ComparisonDetailOut)
def update_comparison(
    comparison_id: int,
    body: ComparisonUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    comp, col_name = _get_accessible_comparison(db, comparison_id, user)

    if body.collection_id is not None and body.collection_id != comp.collection_id:
        col = _validate_collection(db, body.collection_id, user)
        comp.collection_id = col.id
        col_name = col.name
    if body.title is not None:
        comp.title = body.title
    if body.shared_foundations is not None:
        comp.shared_foundations = body.shared_foundations.strip() or None
    if body.primary_divergence is not None:
        comp.primary_divergence = body.primary_divergence.strip() or None
    if body.notes is not None:
        comp.notes = body.notes.strip() or None
    if body.status is not None:
        comp.status = body.status

    if body.paper_ids is not None:
        papers = _validate_papers(db, body.paper_ids, user)
        _sync_paper_links(db, comp, papers, body.paper_notes)
    elif body.paper_notes is not None:
        notes_by_pid = {n.paper_id: n for n in body.paper_notes}
        links = db.scalars(
            select(ComparisonPaper).where(ComparisonPaper.comparison_id == comp.id)
        ).all()
        for link in links:
            note = notes_by_pid.get(link.paper_id)
            if note:
                link.objective_note = note.objective_note.strip() if note.objective_note else None
                link.methodology_note = note.methodology_note.strip() if note.methodology_note else None
                link.benchmark_note = note.benchmark_note.strip() if note.benchmark_note else None
                link.limitation_note = note.limitation_note.strip() if note.limitation_note else None

    db.commit()
    db.refresh(comp)
    return _serialize_detail(db, comp, col_name)


@router.delete("/{comparison_id}")
def delete_comparison(
    comparison_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    comp, _col_name = _get_accessible_comparison(db, comparison_id, user)
    db.delete(comp)
    db.commit()
    return {"ok": True, "message": "Comparison deleted."}
