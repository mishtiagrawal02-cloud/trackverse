"""
Database setup — SQLite for local/demo use.
PRD Phase 3 calls for PostgreSQL migration before multi-user deployment.
Swapping the engine line below to a Postgres URL is the only change needed
because all models use standard SQLAlchemy ORM with no SQLite-specific syntax.
"""
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

SQLALCHEMY_DATABASE_URL = "sqlite:///./backend/trackverse.db"
# PRODUCTION (Phase 3): "postgresql://user:pass@host/dbname"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},  # SQLite-only, remove for Postgres
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
