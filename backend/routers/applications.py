"""
Application CRUD routes — scoped to the current student.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List

from ..database import get_db
from .. import models, schemas
from .student import get_current_student

router = APIRouter(prefix="/api/applications", tags=["applications"])


@router.post("/", response_model=schemas.ApplicationOut, status_code=201)
def create_application(
    payload: schemas.ApplicationCreate,
    db: Session = Depends(get_db),
    student: models.Student = Depends(get_current_student),
):
    """
    Called by the extension on every detected submission (Phase 1).
    Auto-creates a CalendarEvent if a deadline was captured.
    """
    app_row = models.Application(
        student_id=student.id,
        **payload.model_dump()
    )
    db.add(app_row)
    db.commit()
    db.refresh(app_row)

    if payload.deadline:
        event = models.CalendarEvent(
            student_id=student.id,
            title=f"{payload.name} — application deadline",
            event_type="application_deadline",
            event_date=payload.deadline,
            source="extension",
            application_id=app_row.id,
        )
        db.add(event)
        db.commit()

    return app_row


@router.get("/", response_model=List[schemas.ApplicationOut])
def list_applications(
    db: Session = Depends(get_db),
    student: models.Student = Depends(get_current_student),
):
    return (
        db.query(models.Application)
        .filter(models.Application.student_id == student.id)
        .order_by(models.Application.applied_at.desc())
        .all()
    )


@router.patch("/{app_id}", response_model=schemas.ApplicationOut)
def update_application(
    app_id: int,
    payload: schemas.ApplicationUpdate,
    db: Session = Depends(get_db),
    student: models.Student = Depends(get_current_student),
):
    app_row = db.query(models.Application).filter(
        models.Application.id == app_id,
        models.Application.student_id == student.id,
    ).first()
    if not app_row:
        raise HTTPException(status_code=404, detail="Application not found")

    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(app_row, key, value)
    if "status" in data:
        app_row.status_updated_at = datetime.utcnow()
    db.commit()
    db.refresh(app_row)
    return app_row


@router.delete("/{app_id}")
def delete_application(
    app_id: int,
    db: Session = Depends(get_db),
    student: models.Student = Depends(get_current_student),
):
    app_row = db.query(models.Application).filter(
        models.Application.id == app_id,
        models.Application.student_id == student.id,
    ).first()
    if not app_row:
        raise HTTPException(status_code=404, detail="Application not found")
    db.delete(app_row)
    db.commit()
    return {"message": "Deleted"}
