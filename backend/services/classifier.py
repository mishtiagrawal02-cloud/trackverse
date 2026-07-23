"""
Email classifier — the core of Phase 2's automatic status + calendar tracking.

Handles TWO separate detection tasks from the same inbox scan, per PRD Phase 2
and the calendar/academic feature added on top of it:

1. APPLICATION STATUS emails
   "You've been shortlisted", "Unfortunately, we will not be moving forward"
   → updates the matching Application row's status

2. ACADEMIC DATE emails
   "End Semester Examination schedule", "Assignment 3 submission deadline"
   → creates a CalendarEvent so it shows up next to application deadlines

Both use a two-stage approach exactly as specified in the PRD:
  Stage 1 — regex pre-screen (free, instant, ~85% of real emails)
  Stage 2 — Claude API fallback ONLY when regex confidence is low
            (keeps cost near zero; most emails never reach this stage)

If ANTHROPIC_API_KEY is not set, Stage 2 is skipped entirely and the
classifier falls back to "unclear" rather than crashing. This means the
whole pipeline works out of the box on regex alone — Claude only sharpens
the edge cases.
"""
import os
import re
import json
from datetime import datetime
from dateutil import parser as date_parser

# ── STAGE 1: regex patterns ──────────────────────────────────────────────

STATUS_PATTERNS = {
    "shortlisted": r"shortlist|moving forward|next round|next stage|advance.*round",
    "rejected": r"unfortunately|not moving forward|other candidates|not selected|regret to inform|will not be proceeding",
    "selected": r"\boffer\b|you.{0,15}selected|congratulations.*(join|team|offer)|pleased to inform|welcome to the team",
    "interview_scheduled": r"schedule.{0,15}interview|interview.{0,15}schedule|calendar invite.*interview",
    "applied": r"received your application|application received|thank you for applying|registration confirmed|successfully submitted",
}

ACADEMIC_PATTERNS = {
    "academic_exam": r"end.?sem(ester)?\s+exam|mid.?sem(ester)?\s+exam|examination\s+(schedule|date|timetable)|\bviva\b|practical exam|semester exam",
    "academic_submission": r"assignment.{0,15}(due|deadline|submission)|paper submission|project submission|report submission|submit.{0,15}(assignment|paper|project|report)|term paper",
}

# Very rough date extraction — looks for date-like substrings near
# keywords such as "on", "by", "date:", then parses with dateutil (fuzzy).
DATE_HINT = re.compile(
    r"(?:on|by|date\s*:?|deadline\s*:?)\s*([A-Za-z0-9,\s]{6,25}\d{2,4})",
    re.IGNORECASE,
)


def _extract_date(text: str) -> str | None:
    """Best-effort date extraction. Returns ISO date string or None."""
    match = DATE_HINT.search(text)
    candidates = [match.group(1)] if match else []
    # Fallback: just try dateutil fuzzy parse on the whole first 300 chars
    candidates.append(text[:300])
    for c in candidates:
        try:
            dt = date_parser.parse(c, fuzzy=True, dayfirst=True)
            # sanity check — reject dates absurdly far in past/future
            if 2024 <= dt.year <= 2030:
                return dt.date().isoformat()
        except (ValueError, OverflowError):
            continue
    return None


STATUS_PRIORITY = ["rejected", "selected", "interview_scheduled", "shortlisted", "applied"]
# Order matters: rejection phrasing like "will not be moving forward" contains
# the substring "moving forward", which would false-positive as "shortlisted"
# if that pattern were checked first. Checking rejected before shortlisted
# fixes this without fragile negative-lookbehind regex — a rejection email
# essentially never also carries a genuine shortlist signal, so whichever
# category is checked first wins; put the more definitive/negative one first.


def _regex_classify(subject: str, body: str) -> dict:
    text = f"{subject}\n{body}".lower()

    for status in STATUS_PRIORITY:
        pattern = STATUS_PATTERNS[status]
        if re.search(pattern, text):
            return {
                "category": "application_status",
                "status": status,
                "confidence": 0.9,
                "org_name": _guess_org(subject, body),
                "date": None,
            }

    for etype, pattern in ACADEMIC_PATTERNS.items():
        if re.search(pattern, text):
            return {
                "category": "academic",
                "event_type": etype,
                "confidence": 0.85,
                "title": subject.strip()[:120],
                "date": _extract_date(body) or _extract_date(subject),
            }

    return {"category": "unclear", "confidence": 0.0}


_ORG_STOPWORDS = {
    "update", "your", "regarding", "offer", "letter", "dear", "thank",
    "you", "re", "fwd", "congratulations", "application", "status",
    "the", "on", "about", "invitation", "important", "reminder",
}


def _guess_org(subject: str, body: str) -> str:
    """
    Crude organization guess from subject line — groups consecutive
    capitalized words (skipping common sentence-starter/subject-line
    stopwords) into a candidate org name, then picks the longest group.

    "Update on your Walmart Labs application" -> "Walmart Labs"
    "Offer Letter — HackWithInfy Winner"       -> "HackWithInfy Winner"

    This is intentionally simple; Stage 2 (Claude) does the real
    extraction when regex confidence is insufficient for matching.
    """
    words = re.findall(r"[A-Za-z][A-Za-z\-]*", subject)
    groups, current = [], []

    for w in words:
        is_cap = w[:1].isupper() and len(w) > 2
        is_stop = w.lower() in _ORG_STOPWORDS
        if is_cap and not is_stop:
            current.append(w)
        else:
            if current:
                groups.append(current)
            current = []
    if current:
        groups.append(current)

    if not groups:
        return "Unknown"

    best = max(groups, key=len)
    return " ".join(best)


# ── STAGE 2: Claude fallback (optional) ──────────────────────────────────

CLASSIFY_SYSTEM_PROMPT = """You are an email classifier for a student application and academic tracker.
Given an email subject and body, determine ONE of two categories and extract structured data.

Return ONLY valid JSON, no other text, in exactly one of these two shapes:

If it's about a job/internship/hackathon application status:
{"category": "application_status", "status": "shortlisted|rejected|selected|interview_scheduled|applied|unclear", "confidence": 0.0-1.0, "org_name": "string"}

If it's about an academic exam or assignment/paper deadline:
{"category": "academic", "event_type": "academic_exam|academic_submission", "confidence": 0.0-1.0, "title": "string", "date": "YYYY-MM-DD or null"}

If neither applies:
{"category": "unclear", "confidence": 0.0}

Rules:
- Be conservative — only high confidence if the email explicitly confirms the outcome or date
- "unfortunately" / "not moving forward" → rejected
- "schedule an interview" → interview_scheduled
- College/university sender + exam or submission language → academic
"""


def _claude_classify(subject: str, body: str) -> dict | None:
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        return None  # Stage 2 unavailable — caller falls back to regex result

    try:
        import anthropic
        client = anthropic.Anthropic(api_key=api_key)
        resp = client.messages.create(
            model="claude-haiku-4-5",
            max_tokens=300,
            system=CLASSIFY_SYSTEM_PROMPT,
            messages=[{"role": "user", "content": f"Subject: {subject}\n\nBody: {body[:2000]}"}],
        )
        raw = resp.content[0].text.strip()
        raw = raw.replace("```json", "").replace("```", "").strip()
        return json.loads(raw)
    except Exception as e:
        print(f"TV: Claude classification failed, falling back to regex — {e}")
        return None


def classify_email(subject: str, body: str) -> dict:
    """
    Main entry point. Two-stage classification:
      1. Regex pre-screen — free, instant
      2. Claude fallback — only if regex confidence < 0.85
    """
    result = _regex_classify(subject, body)

    if result.get("confidence", 0) < 0.85:
        claude_result = _claude_classify(subject, body)
        if claude_result:
            return claude_result

    return result
