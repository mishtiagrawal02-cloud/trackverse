"""
Student profile routes.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional

from ..database import get_db
from .. import models, schemas

router = APIRouter(prefix="/api/student", tags=["student"])


def get_current_student(db: Session = Depends(get_db)) -> models.Student:
    """Dependency: resolve the current student from the single UserToken."""
    token = db.query(models.UserToken).first()
    if not token or not token.student_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated — connect Gmail first.",
        )
    student = db.query(models.Student).filter(models.Student.id == token.student_id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Student record not found.",
        )
    return student


@router.get("/me", response_model=schemas.StudentOut)
def get_profile(current_student: models.Student = Depends(get_current_student)):
    """Return the current student's profile."""
    return current_student


@router.patch("/me", response_model=schemas.StudentOut)
def update_profile(
    payload: schemas.StudentUpdate,
    db: Session = Depends(get_db),
    current_student: models.Student = Depends(get_current_student),
):
    """Update the current student's profile fields."""
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(current_student, key, value)
    current_student.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(current_student)
    return current_student
