"""Pydantic request/response schemas."""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime


# ── Student ──────────────────────────────────────────────────────────────


class StudentUpdate(BaseModel):
    name: Optional[str] = None
    college: Optional[str] = None
    major: Optional[str] = None
    graduation_year: Optional[int] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None


class StudentOut(BaseModel):
    id: int
    email: str
    name: Optional[str] = None
    college: Optional[str] = None
    major: Optional[str] = None
    graduation_year: Optional[int] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ── Application ──────────────────────────────────────────────────────────


class ApplicationCreate(BaseModel):
    name: str
    organization: str
    role: Optional[str] = None
    type: Optional[str] = "Internship"
    platform: Optional[str] = "Other"
    status: Optional[str] = "Applied"
    url: Optional[str] = None
    jd_text: Optional[str] = None
    deadline: Optional[str] = None


class ApplicationUpdate(BaseModel):
    status: Optional[str] = None
    final_outcome: Optional[str] = None
    deadline: Optional[str] = None


class ApplicationOut(BaseModel):
    id: int
    student_id: int
    name: str
    organization: str
    role: Optional[str]
    type: str
    platform: str
    status: str
    url: Optional[str]
    deadline: Optional[str]
    final_outcome: Optional[str]
    applied_at: datetime
    status_updated_at: datetime

    class Config:
        from_attributes = True


# ── Calendar Event ───────────────────────────────────────────────────────


class CalendarEventCreate(BaseModel):
    title: str
    event_type: str
    event_date: str
    source: Optional[str] = "manual"
    notes: Optional[str] = None
    application_id: Optional[int] = None


class CalendarEventOut(BaseModel):
    id: int
    student_id: int
    title: str
    event_type: str
    event_date: str
    source: str
    notes: Optional[str]
    application_id: Optional[int]

    class Config:
        from_attributes = True


# ── Gmail ────────────────────────────────────────────────────────────────


class GmailStatus(BaseModel):
    connected: bool
    gmail_email: Optional[str] = None
    last_synced: Optional[datetime] = None
