"""
Gmail routes.
"""
import json
import os
import base64
from email.mime.text import MIMEText
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Dict, Any

from ..database import get_db
from .. import models, schemas
from ..services.classifier import classify_email
from ..services.matcher import match_email_to_application
from .student import get_current_student

router = APIRouter(prefix="/api/gmail", tags=["gmail"])

def _get_gmail_service(db: Session, student: models.Student):
    """Create and return a Gmail service object using stored credentials."""
    token = db.query(models.UserToken).filter(
        models.UserToken.student_id == student.id
    ).first()
    if not token or not token.access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Gmail not connected. Please authenticate first."
        )

    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build

    credentials = Credentials(
        token=token.access_token,
        refresh_token=token.refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=os.getenv("GOOGLE_CLIENT_ID"),
        client_secret=os.getenv("GOOGLE_CLIENT_SECRET")
    )

    # Check if token is expired and refresh if necessary
    if credentials.expired and credentials.refresh_token:
        from google.auth.transport.requests import Request
        try:
            credentials.refresh(Request())
            # Update the token in the database
            token.access_token = credentials.token
            token.token_expiry = credentials.expiry
            db.commit()
        except Exception as e:
            # If refresh fails, we need to re-authenticate
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Failed to refresh access token. Please re-authenticate."
            )

    service = build("gmail", "v1", credentials=credentials)
    return service


def _load_emails_from_gmail(db: Session, student: models.Student) -> List[Dict[str, str]]:
    """
    Fetch emails from Gmail API relevant to upcoming tasks.

    Uses multiple queries to cover:
      - Recent emails (last 7 days) for application status updates
      - Academic / deadline / submission related emails (last 30 days)
      - Upcoming-event emails (keywords like "schedule", "upcoming", "reminder")
    """
    service = _get_gmail_service(db, student)

    # Multiple search queries to capture different types of upcoming tasks
    search_queries = [
        # Recent emails for application status updates
        "newer_than:7d",
        # Academic dates — exam schedules, deadlines
        "(exam OR examination OR semester OR viva OR assignment OR submission OR deadline) newer_than:30d",
        # Upcoming events / reminders
        "(upcoming OR schedule OR reminder OR due OR calendar) newer_than:30d",
        # Application-related (interviews, offers, shortlists)
        "(interview OR shortlist OR offer OR application OR applied) newer_than:30d",
    ]

    seen_ids = set()
    emails = []

    for query in search_queries:
        try:
            results = service.users().messages().list(
                userId="me",
                q=query,
                maxResults=30
            ).execute()
        except Exception as e:
            print(f"TV: Gmail query failed — {query[:60]}: {str(e)}")
            continue

        messages = results.get('messages', [])

        for message in messages:
            msg_id = message['id']
            if msg_id in seen_ids:
                continue
            seen_ids.add(msg_id)

            try:
                msg = service.users().messages().get(userId="me", id=msg_id, format='full').execute()

                # Extract headers
                headers = msg['payload'].get('headers', [])
                subject = next((h['value'] for h in headers if h['name'].lower() == 'subject'), "(No Subject)")
                sender = next((h['value'] for h in headers if h['name'].lower() == 'from'), "(No Sender)")

                # Get email body
                body = ""
                if 'parts' in msg['payload']:
                    for part in msg['payload']['parts']:
                        if part['mimeType'] == 'text/plain':
                            data = part['body'].get('data', '')
                            if data:
                                body = base64.urlsafe_b64decode(data).decode('utf-8')
                                break
                        elif part['mimeType'] == 'text/html':
                            data = part['body'].get('data', '')
                            if data and not body:
                                body = base64.urlsafe_b64decode(data).decode('utf-8')
                else:
                    data = msg['payload']['body'].get('data', '')
                    if data:
                        body = base64.urlsafe_b64decode(data).decode('utf-8')

                emails.append({
                    "subject": subject,
                    "body": body[:2000],
                    "sender": sender
                })
            except Exception as e:
                print(f"TV: Error processing message {msg_id}: {str(e)}")
                continue

    return emails


@router.get("/status", response_model=schemas.GmailStatus)
def gmail_status(db: Session = Depends(get_db)):
    token = db.query(models.UserToken).first()
    if not token or not token.access_token:
        return schemas.GmailStatus(connected=False)
    return schemas.GmailStatus(
        connected=True,
        gmail_email=token.gmail_email,
        last_synced=token.connected_at,
    )


@router.post("/sync")
def sync_gmail(
    db: Session = Depends(get_db),
    student: models.Student = Depends(get_current_student),
):
    """
    Runs every captured email through the classifier, then either:
      - updates a matching Application's status, or
      - creates a CalendarEvent for an academic date
    All scoped to the current student.
    """
    try:
        emails = _load_emails_from_gmail(db, student)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to load emails: {str(e)}"
        )

    updated_applications = 0
    created_events = 0

    for email in emails:
        result = classify_email(email["subject"], email["body"])
        category = result.get("category")

        if category == "application_status":
            status = result.get("status")
            if status in (None, "unclear", "applied"):
                continue
            org = result.get("org_name", "Unknown")
            match = match_email_to_application(org, db)
            if match and match.status != status.capitalize():
                match.status = status.capitalize()
                match.status_updated_at = datetime.utcnow()
                if status in ("selected", "rejected"):
                    match.final_outcome = status.capitalize()
                db.commit()
                updated_applications += 1

        elif category == "academic":
            title = result.get("title", "Academic date")
            event_date = result.get("date")
            if not event_date:
                continue
            exists = db.query(models.CalendarEvent).filter(
                models.CalendarEvent.student_id == student.id,
                models.CalendarEvent.title == title,
                models.CalendarEvent.event_date == event_date,
            ).first()
            if exists:
                continue
            event = models.CalendarEvent(
                student_id=student.id,
                title=title,
                event_type=result.get("event_type", "academic_exam"),
                event_date=event_date,
                source="gmail",
                notes=email["body"][:200],
            )
            db.add(event)
            db.commit()
            created_events += 1

    # Update the last_synced timestamp
    token = db.query(models.UserToken).first()
    if token:
        token.connected_at = datetime.utcnow()
        db.commit()

    return {
        "processed": len(emails),
        "applications_updated": updated_applications,
        "calendar_events_created": created_events,
    }