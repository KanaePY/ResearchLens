"""Research Collections CRUD routes (per-user isolated, admins can view all)."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db import get_db
from app.models.collection import Collection
from app.models.comparison import Comparison
from app.models.paper import Paper
from app.models.user import User
from app.schemas.collection import CollectionCreate, CollectionOut, CollectionUpdate

router = APIRouter(prefix="/api/collections", tags=["collections"])


def _serialize_collection(db: Session, col: Collection) -> CollectionOut:
    paper_count = db.scalar(select(func.count(Paper.id)).where(Paper.collection_id == col.id)) or 0
    comp_count = db.scalar(select(func.count(Comparison.id)).where(Comparison.collection_id == col.id)) or 0
    return CollectionOut(
        id=col.id,
        user_id=col.user_id,
        name=col.name,
        description=col.description,
        field_tag=col.field_tag,
        paper_count=paper_count,
        comparison_count=comp_count,
        created_at=col.created_at,
        updated_at=col.updated_at,
    )


def _get_accessible_collection(db: Session, collection_id: int, user: User) -> Collection:
    col = db.get(Collection, collection_id)
    if not col:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Collection not found.")
    if user.role != "admin" and col.user_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have access to this collection.")
    return col


@router.get("", response_model=list[CollectionOut])
def list_collections(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Collection).order_by(Collection.updated_at.desc(), Collection.id.desc())
    if user.role != "admin":
        stmt = stmt.where(Collection.user_id == user.id)
    rows = db.scalars(stmt).all()
    return [_serialize_collection(db, c) for c in rows]


@router.post("", status_code=status.HTTP_201_CREATED, response_model=CollectionOut)
def create_collection(
    body: CollectionCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = Collection(
        user_id=user.id,
        name=body.name,
        description=body.description.strip() if body.description else None,
        field_tag=body.field_tag.strip() if body.field_tag else "General",
    )
    db.add(col)
    db.commit()
    db.refresh(col)
    return _serialize_collection(db, col)


@router.get("/{collection_id}", response_model=CollectionOut)
def get_collection(
    collection_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_accessible_collection(db, collection_id, user)
    return _serialize_collection(db, col)


@router.put("/{collection_id}", response_model=CollectionOut)
def update_collection(
    collection_id: int,
    body: CollectionUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_accessible_collection(db, collection_id, user)
    if body.name is not None:
        col.name = body.name
    if body.description is not None:
        col.description = body.description.strip() or None
    if body.field_tag is not None:
        col.field_tag = body.field_tag.strip() or "General"
    db.commit()
    db.refresh(col)
    return _serialize_collection(db, col)


@router.delete("/{collection_id}")
def delete_collection(
    collection_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = _get_accessible_collection(db, collection_id, user)
    db.delete(col)
    db.commit()
    return {"ok": True, "message": "Collection deleted."}
