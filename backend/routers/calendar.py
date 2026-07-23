"""
Calendar routes — scoped to the current student.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from .. import models, schemas
from .student import get_current_student

router = APIRouter(prefix="/api/calendar", tags=["calendar"])


@router.get("/events", response_model=List[schemas.CalendarEventOut])
def list_events(
    start: Optional[str] = Query(None, description="ISO date, inclusive"),
    end: Optional[str] = Query(None, description="ISO date, inclusive"),
    event_type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    student: models.Student = Depends(get_current_student),
):
    q = db.query(models.CalendarEvent).filter(
        models.CalendarEvent.student_id == student.id
    )
    if start:
        q = q.filter(models.CalendarEvent.event_date >= start)
    if end:
        q = q.filter(models.CalendarEvent.event_date <= end)
    if event_type:
        q = q.filter(models.CalendarEvent.event_type == event_type)
    return q.order_by(models.CalendarEvent.event_date.asc()).all()


@router.post("/events", response_model=schemas.CalendarEventOut, status_code=201)
def create_event(
    payload: schemas.CalendarEventCreate,
    db: Session = Depends(get_db),
    student: models.Student = Depends(get_current_student),
):
    event = models.CalendarEvent(student_id=student.id, **payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.delete("/events/{event_id}")
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    student: models.Student = Depends(get_current_student),
):
    event = db.query(models.CalendarEvent).filter(
        models.CalendarEvent.id == event_id,
        models.CalendarEvent.student_id == student.id,
    ).first()
    if event:
        db.delete(event)
        db.commit()
    return {"message": "Deleted"}
