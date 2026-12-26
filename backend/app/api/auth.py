from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUser, Db
from app.core.ratelimit import limit
from app.core.security import create_token, hash_password, verify_password
from app.models import User
from app.schemas import Credentials, Token, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])
DUMMY_HASH = hash_password("timing-equaliser")


@router.post("/register", response_model=UserOut, status_code=201, dependencies=[limit("register", 5)])
def register(body: Credentials, db: Db):
    user = User(email=body.email, password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        raise HTTPException(409, "That email is already registered") from exc
    return user


@router.post("/login", response_model=Token, dependencies=[limit("login", 10)])
def login(body: Credentials, db: Db):
    user = db.scalar(select(User).where(User.email == body.email))
    valid = verify_password(body.password, user.password_hash if user else DUMMY_HASH)
    if not user or not valid:
        raise HTTPException(401, "Incorrect email or password")
    return Token(access_token=create_token(str(user.id)))


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return user
