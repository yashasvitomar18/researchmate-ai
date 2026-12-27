
import os
import secrets

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token

from app.api.deps import CurrentUser, Db
from app.core.ratelimit import limit
from app.core.security import create_token, hash_password, verify_password
from app.models import User
from app.schemas import Credentials, Token, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])

DUMMY_HASH = hash_password("timing-equaliser")


class GoogleCredentials(BaseModel):
    credential: str


@router.post(
    "/register",
    response_model=UserOut,
    status_code=201,
    dependencies=[limit("register", 5)]
)
def register(body: Credentials, db: Db):
    user = User(
        email=body.email,
        password_hash=hash_password(body.password)
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            409,
            "That email is already registered"
        ) from exc

    return user


@router.post(
    "/login",
    response_model=Token,
    dependencies=[limit("login", 10)]
)
def login(body: Credentials, db: Db):
    user = db.scalar(
        select(User).where(User.email == body.email)
    )

    valid = verify_password(
        body.password,
        user.password_hash if user else DUMMY_HASH
    )

    if not user or not valid:
        raise HTTPException(
            401,
            "Incorrect email or password"
        )

    return Token(
        access_token=create_token(str(user.id))
    )


@router.post(
    "/google",
    response_model=Token,
    dependencies=[limit("google_login", 10)]
)
def google_login(body: GoogleCredentials, db: Db):
    client_id = os.getenv("GOOGLE_CLIENT_ID")

    if not client_id:
        raise HTTPException(
            500,
            "Google authentication is not configured"
        )

    try:
        payload = id_token.verify_oauth2_token(
            body.credential,
            GoogleRequest(),
            client_id
        )
    except ValueError:
        raise HTTPException(
            401,
            "Invalid Google ID token"
        )

    email = payload.get("email", "").lower()
    email_verified = payload.get("email_verified", False)

    if not email or email_verified is not True:
        raise HTTPException(
            401,
            "Google email is not verified"
        )

    user = db.scalar(
        select(User).where(User.email == email)
    )

    if not user:
        user = User(
            email=email,
            password_hash=hash_password(
                secrets.token_urlsafe(32)
            )
        )

        db.add(user)

        try:
            db.commit()
            db.refresh(user)
        except IntegrityError:
            db.rollback()
            user = db.scalar(
                select(User).where(User.email == email)
            )

            if not user:
                raise HTTPException(
                    500,
                    "Could not create Google account"
                )

    return Token(
        access_token=create_token(str(user.id))
    )


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return user
