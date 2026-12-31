"""Papers and PDF upload/management CRUD routes."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import MAX_UPLOAD_BYTES, MAX_UPLOAD_MB
from app.core.security import get_current_user
from app.db import get_db
from app.models.collection import Collection
from app.models.paper import Paper, ProcessingJob
from app.models.user import User
from app.schemas.paper import PaperOut, PaperUpdate
from app.storage import storage

router = APIRouter(prefix="/api/papers", tags=["papers"])


def _serialize_paper(paper: Paper, collection_name: str) -> PaperOut:
    return PaperOut(
        id=paper.id,
        collection_id=paper.collection_id,
        collection_name=collection_name,
        user_id=paper.user_id,
        title=paper.title,
        authors=paper.authors,
        year=paper.year,
        venue=paper.venue,
        identifier=paper.identifier,
        summary_note=paper.summary_note,
        original_filename=paper.original_filename,
        file_size_bytes=paper.file_size_bytes,
        has_file=bool(paper.file_path),
        page_count=paper.page_count,
        status=paper.status,
        failure_reason=paper.failure_reason,
        created_at=paper.created_at,
        updated_at=paper.updated_at,
    )


def _get_accessible_paper(db: Session, paper_id: int, user: User) -> tuple[Paper, str]:
    row = db.execute(
        select(Paper, Collection.name).join(Collection, Paper.collection_id == Collection.id).where(Paper.id == paper_id)
    ).first()
    if not row:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Paper not found.")
    paper, col_name = row
    if user.role != "admin" and paper.user_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have access to this paper.")
    return paper, col_name


def _get_accessible_collection(db: Session, collection_id: int, user: User) -> Collection:
    col = db.get(Collection, collection_id)
    if not col:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Collection not found.")
    if user.role != "admin" and col.user_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have access to that collection.")
    return col


@router.get("", response_model=list[PaperOut])
def list_papers(
    collection_id: int | None = Query(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Paper, Collection.name)
        .join(Collection, Paper.collection_id == Collection.id)
        .order_by(Paper.created_at.desc(), Paper.id.desc())
    )
    if user.role != "admin":
        stmt = stmt.where(Paper.user_id == user.id)
    if collection_id is not None:
        stmt = stmt.where(Paper.collection_id == collection_id)
    return [_serialize_paper(p, col_name) for p, col_name in db.execute(stmt).all()]


@router.get("/{paper_id}", response_model=PaperOut)
def get_paper(
    paper_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    paper, col_name = _get_accessible_paper(db, paper_id, user)
    return _serialize_paper(paper, col_name)


@router.post("", status_code=status.HTTP_201_CREATED, response_model=PaperOut)
async def create_paper(
    collection_id: int = Form(...),
    title: str = Form(...),
    authors: str = Form(default=""),
    year: int | None = Form(default=None),
    venue: str = Form(default=""),
    identifier: str = Form(default=""),
    summary_note: str = Form(default=""),
    file: UploadFile | None = File(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    clean_title = title.strip()
    if not clean_title:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Paper title is required.")
    if year is not None and not (1900 <= year <= 2100):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Publication year must be between 1900 and 2100.")

    col = _get_accessible_collection(db, collection_id, user)

    storage_key: str | None = None
    file_hash: str | None = None
    original_filename: str | None = None
    file_size_bytes: int | None = None

    if file is not None and file.filename:
        if not file.filename.lower().endswith(".pdf"):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Only PDF files (.pdf) are allowed.")
        data = await file.read()
        if not data:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Uploaded PDF file is empty.")
        if len(data) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                f"PDF exceeds the maximum allowed size of {MAX_UPLOAD_MB} MB.",
            )
        if not data.startswith(b"%PDF-"):
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Invalid file content: file is not a valid PDF document.",
            )

        storage_key, file_hash = storage.save(user.id, data, ".pdf")
        existing = db.scalar(
            select(Paper.id).where(Paper.user_id == user.id, Paper.file_hash == file_hash)
        )
        if existing:
            storage.delete(storage_key)
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "This PDF has already been uploaded to your library (duplicate SHA-256 hash).",
            )
        original_filename = file.filename
        file_size_bytes = len(data)

    paper = Paper(
        collection_id=col.id,
        user_id=user.id,
        title=clean_title,
        authors=authors.strip(),
        year=year,
        venue=venue.strip() or None,
        identifier=identifier.strip() or None,
        summary_note=summary_note.strip() or None,
        file_path=storage_key,
        original_filename=original_filename,
        file_size_bytes=file_size_bytes,
        file_hash=file_hash,
        status="queued",
    )
    db.add(paper)
    db.flush()

    db.add(ProcessingJob(paper_id=paper.id, status="queued"))
    db.commit()
    db.refresh(paper)
    return _serialize_paper(paper, col.name)


@router.get("/{paper_id}/download")
def download_paper(
    paper_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    paper, _col_name = _get_accessible_paper(db, paper_id, user)
    if not paper.file_path:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No PDF file is attached to this paper.")
    try:
        path = storage.resolve_path(paper.file_path)
    except ValueError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid stored file path.")
    if not path.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Stored PDF file could not be found on disk.")
    return FileResponse(
        path=path,
        media_type="application/pdf",
        filename=paper.original_filename or f"paper_{paper.id}.pdf",
    )


@router.put("/{paper_id}", response_model=PaperOut)
def update_paper(
    paper_id: int,
    body: PaperUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    paper, col_name = _get_accessible_paper(db, paper_id, user)

    if body.collection_id is not None and body.collection_id != paper.collection_id:
        col = _get_accessible_collection(db, body.collection_id, user)
        paper.collection_id = col.id
        col_name = col.name
    if body.title is not None:
        paper.title = body.title
    if body.authors is not None:
        paper.authors = body.authors.strip()
    if body.year is not None:
        paper.year = body.year
    if body.venue is not None:
        paper.venue = body.venue.strip() or None
    if body.identifier is not None:
        paper.identifier = body.identifier.strip() or None
    if body.summary_note is not None:
        paper.summary_note = body.summary_note.strip() or None
    if body.status is not None:
        paper.status = body.status

    db.commit()
    db.refresh(paper)
    return _serialize_paper(paper, col_name)


@router.delete("/{paper_id}")
def delete_paper(
    paper_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    paper, _col_name = _get_accessible_paper(db, paper_id, user)
    storage.delete(paper.file_path)
    db.delete(paper)
    db.commit()
    return {"ok": True, "message": "Paper deleted."}
