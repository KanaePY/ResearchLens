"""Administrator routes: manage users and inspect system-wide stats."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db import get_db
from app.models.collection import Collection
from app.models.comparison import Comparison
from app.models.paper import Paper, PaperNote, ProcessingJob
from app.models.user import User
from app.schemas.auth import AdminUserUpdateRequest, UserOut

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/stats")
def system_stats(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    status_rows = db.execute(select(Paper.status, func.count(Paper.id)).group_by(Paper.status)).all()
    job_rows = db.execute(select(ProcessingJob.status, func.count(ProcessingJob.id)).group_by(ProcessingJob.status)).all()
    return {
        "total_users": db.scalar(select(func.count(User.id))) or 0,
        "active_users": db.scalar(select(func.count(User.id)).where(User.is_active.is_(True))) or 0,
        "total_collections": db.scalar(select(func.count(Collection.id))) or 0,
        "total_papers": db.scalar(select(func.count(Paper.id))) or 0,
        "total_notes": db.scalar(select(func.count(PaperNote.id))) or 0,
        "total_comparisons": db.scalar(select(func.count(Comparison.id))) or 0,
        "papers_by_status": {s: c for s, c in status_rows},
        "jobs_by_status": {s: c for s, c in job_rows},
    }


@router.get("/users", response_model=list[UserOut])
def list_users(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.scalars(select(User).order_by(User.created_at.desc())).all()


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    body: AdminUserUpdateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found.")
    if target.id == admin.id and body.is_active is False:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You cannot deactivate your own admin account.")
    if body.role is not None:
        target.role = body.role
    if body.is_active is not None:
        target.is_active = body.is_active
    db.commit()
    db.refresh(target)
    return target


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found.")
    if target.id == admin.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You cannot delete your own admin account.")
    db.delete(target)
    db.commit()
    return {"ok": True, "message": "User deleted."}
