"""
SQLAlchemy models.

Student            — core user: name, college, major, graduation year, links
Application       — core tracked entry, captured by extension, linked to Student
CalendarEvent      — unified calendar: application deadlines + academic dates
UserToken          — Gmail OAuth token storage, linked to Student
InterviewExperience — Phase 8 scaffold, gated behind 500+ reports, NOT active
UserSkillGap        — Phase 5 scaffold, gated behind 200+ users, NOT active
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base


class Student(Base):
    """
    Core student/user record. Created during first Gmail OAuth login.
    All data (applications, events, tokens) links back to this record.
    """
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=True)
    college = Column(String, nullable=True)
    major = Column(String, nullable=True)
    graduation_year = Column(Integer, nullable=True)
    linkedin_url = Column(String, nullable=True)
    github_url = Column(String, nullable=True)
    portfolio_url = Column(String, nullable=True)
    bio = Column(Text, nullable=True)
    avatar_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    applications = relationship("Application", back_populates="student")
    calendar_events = relationship("CalendarEvent", back_populates="student")
    tokens = relationship("UserToken", back_populates="student")


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    organization = Column(String, nullable=False)
    role = Column(String, nullable=True)
    type = Column(String, default="Internship")       # Internship/Hackathon/Fellowship/Research/Competition/Other
    platform = Column(String, default="Other")         # LinkedIn/Unstop/Devfolio/Devpost/Internshala/Dare2Compete/Other
    status = Column(String, default="Applied")          # Applied/Shortlisted/Selected/Rejected/Ghosted
    url = Column(String, nullable=True)
    jd_text = Column(Text, nullable=True)               # full JD captured at submission — feeds Phase 5 NLP later
    skills_extracted = Column(Text, nullable=True)       # JSON array string, populated by Phase 5 pipeline (inactive)
    deadline = Column(String, nullable=True)             # ISO date string, parsed at capture time
    final_outcome = Column(String, nullable=True)        # Selected/Rejected/Ghosted — set on outcome
    applied_at = Column(DateTime, default=datetime.utcnow)
    status_updated_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("Student", back_populates="applications")
    calendar_events = relationship("CalendarEvent", back_populates="application")


class CalendarEvent(Base):
    """
    Unified calendar — application deadlines auto-created by the extension,
    plus academic dates (exams, paper submissions) detected from Gmail.
    """
    __tablename__ = "calendar_events"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    event_type = Column(String, nullable=False)
    # event_type values:
    #   "application_deadline" — from extension capture or JD parse
    #   "academic_exam"        — detected from Gmail (end-sem, mid-sem, viva)
    #   "academic_submission"  — detected from Gmail (assignment/paper due)
    #   "manual"                — user-added
    event_date = Column(String, nullable=False)          # ISO date string YYYY-MM-DD
    source = Column(String, default="manual")             # extension / gmail / manual
    notes = Column(Text, nullable=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("Student", back_populates="calendar_events")
    application = relationship("Application", back_populates="calendar_events")


class UserToken(Base):
    """
    Gmail OAuth token storage, linked to a Student record.
    """
    __tablename__ = "user_tokens"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=True, index=True)
    gmail_email = Column(String, nullable=True)
    access_token = Column(String, nullable=True)
    refresh_token = Column(String, nullable=True)
    token_expiry = Column(DateTime, nullable=True)
    connected_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("Student", back_populates="tokens")


class InterviewExperience(Base):
    """
    PRD Phase 8 — RAG Interview Intelligence.
    Table exists so the schema is ready, but the RAG pipeline (pgvector,
    embeddings, retrieval) is NOT implemented here. Hard-gated in the PRD
    behind 500+ submitted reports — shipping this logic on zero real data
    would produce hallucinated, untrustworthy output. Do not activate
    the /api/interview-prep endpoint until that threshold is real.
    """
    __tablename__ = "interview_experiences"

    id = Column(Integer, primary_key=True, index=True)
    company = Column(String, nullable=False)
    role_category = Column(String, nullable=True)
    college_tier = Column(String, nullable=True)
    rounds_count = Column(Integer, nullable=True)
    question_types = Column(Text, nullable=True)   # JSON array string
    difficulty = Column(Integer, nullable=True)     # 1-5
    outcome = Column(String, nullable=True)          # Selected/Rejected
    notes_text = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    flag_count = Column(Integer, default=0)
    is_moderated = Column(Boolean, default=False)
    # notes_embedding — requires pgvector (Postgres-only). Add in Phase 3
    # migration: Column(Vector(384)) from pgvector.sqlalchemy


class UserSkillGap(Base):
    """
    PRD Phase 5 — Market Fit Intelligence output table.
    Populated by the NLP skill-gap pipeline, which is gated behind 200+
    active users per the PRD. Table is ready; pipeline is not implemented.
    """
    __tablename__ = "user_skill_gaps"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, default="default")
    skill = Column(String, nullable=False)
    gap_score = Column(Float, nullable=True)
    identified_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)
