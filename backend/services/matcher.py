"""
Fuzzy matching — links a classified email to the correct Application row.

Uses Python's built-in difflib rather than rapidfuzz/fuzzywuzzy so this
module has zero extra dependencies and works immediately after `pip install
-r requirements.txt`. difflib.SequenceMatcher is slightly less accurate on
tricky partial matches than rapidfuzz, but for organization-name matching
(short strings, mostly exact or near-exact) it performs well. Swap in
rapidfuzz later if match quality becomes a real problem at scale.
"""
from difflib import SequenceMatcher
from sqlalchemy.orm import Session
from ..models import Application

MATCH_THRESHOLD = 0.6  # 0-1 scale; difflib ratio, not percentage


def _similarity(a: str, b: str) -> float:
    return SequenceMatcher(None, a.lower().strip(), b.lower().strip()).ratio()


def match_email_to_application(org_name: str, db: Session) -> Application | None:
    """Returns the best-matching open Application, or None if no good match."""
    if not org_name or org_name == "Unknown":
        return None

    candidates = db.query(Application).filter(
        Application.status.notin_(["Selected", "Rejected"])
    ).all()

    if not candidates:
        return None

    best, best_score = None, 0.0
    for app in candidates:
        score = max(
            _similarity(org_name, app.organization),
            _similarity(org_name, app.name),
        )
        if score > best_score:
            best, best_score = app, score

    return best if best_score >= MATCH_THRESHOLD else None
