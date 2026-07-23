"""
Gmail OAuth authentication endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models
from google_auth_oauthlib.flow import Flow
from google.oauth2 import id_token
from google.auth.transport import requests
import os
import json
from datetime import datetime

router = APIRouter(prefix="/api/auth/gmail", tags=["auth"])

# Google OAuth configuration
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/api/auth/gmail/callback")

# Scopes needed for Gmail access
SCOPES = [
    'https://www.googleapis.com/auth/gmail.modify',
    'https://www.googleapis.com/auth/userinfo.email',
    'openid'
]

@router.get("/start")
def gmail_auth_start(db: Session = Depends(get_db)):
    """Initiate Google OAuth flow."""
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google OAuth not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment."
        )

    flow = Flow.from_client_config(
        {
            "web": {
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [GOOGLE_REDIRECT_URI]
            }
        },
        scopes=SCOPES
    )
    flow.redirect_uri = GOOGLE_REDIRECT_URI

    authorization_url, state = flow.authorization_url(
        access_type='offline',
        include_granted_scopes='true',
        prompt='consent'
    )

    # In a production app, you would store the state in the user's session or a secure cookie
    # For simplicity, we are not implementing state validation here, but you should in production

    return RedirectResponse(authorization_url)

@router.get("/callback")
def gmail_auth_callback(code: str, state: str = None, db: Session = Depends(get_db)):
    """Handle Google OAuth callback."""
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google OAuth not configured"
        )

    try:
        flow = Flow.from_client_config(
            {
                "web": {
                    "client_id": GOOGLE_CLIENT_ID,
                    "client_secret": GOOGLE_CLIENT_SECRET,
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "redirect_uris": [GOOGLE_REDIRECT_URI]
                }
            },
            scopes=SCOPES,
            state=state
        )
        flow.redirect_uri = GOOGLE_REDIRECT_URI

        # Exchange code for tokens
        flow.fetch_token(code=code)

        # Save credentials to database
        credentials = flow.credentials

        # Get user email from token info
        id_info = id_token.verify_oauth2_token(
            credentials.id_token,
            requests.Request(),
            GOOGLE_CLIENT_ID
        )
        user_email = id_info.get('email')

        # ── Create or find the Student record ──
        student = db.query(models.Student).filter(
            models.Student.email == user_email
        ).first()
        if not student:
            # New student — create with email and optionally name from Google
            student = models.Student(
                email=user_email,
                name=id_info.get("name"),
                avatar_url=id_info.get("picture"),
            )
            db.add(student)
            db.flush()  # get student.id before linking

        # ── Update or create token record, linked to student ──
        token = db.query(models.UserToken).first()
        if not token:
            token = models.UserToken(
                student_id=student.id,
                gmail_email=user_email,
                access_token=credentials.token,
                refresh_token=credentials.refresh_token,
                token_expiry=credentials.expiry,
                connected_at=datetime.utcnow()
            )
            db.add(token)
        else:
            token.student_id = student.id
            token.gmail_email = user_email
            token.access_token = credentials.token
            token.refresh_token = credentials.refresh_token
            token.token_expiry = credentials.expiry
            token.connected_at = datetime.utcnow()

        db.commit()

        # Redirect back to frontend
        return RedirectResponse(url="http://localhost:5173/")

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Authentication failed: {str(e)}"
        )