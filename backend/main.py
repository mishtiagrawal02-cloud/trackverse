"""
TrackVerse backend — FastAPI entrypoint.

This module uses relative imports (backend is a package), so it must be
run from the PROJECT ROOT (the folder containing the backend/ directory),
not from inside backend/ itself:

    cd trackverse/           # project root, one level above backend/
    pip install -r backend/requirements.txt
    uvicorn backend.main:app --reload --port 8000

API docs will be at http://127.0.0.1:8000/docs
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")

from .database import engine, Base
from .routers import applications, calendar, gmail, auth, student

Base.metadata.create_all(bind=engine)

app = FastAPI(title="TrackVerse API", version="1.0.0")

# CORS — wide open for local dev / extension access. Tighten before any
# public deployment (Phase 3) to specific origins only.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(applications.router)
app.include_router(calendar.router)
app.include_router(gmail.router)
app.include_router(auth.router)
app.include_router(student.router)


@app.get("/")
def root():
    return {
        "service": "TrackVerse API",
        "status": "running",
        "docs": "/docs",
        "note": "Gmail sync now uses real Gmail API when authenticated. "
                "Use /api/auth/gmail/start to connect your Gmail account.",
    }