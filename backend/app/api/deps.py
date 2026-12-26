import uuid
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.security import read_token
from app.db.session import get_db
from app.models import User

Db = Annotated[Session, Depends(get_db)]
bearer = HTTPBearer(auto_error=False)


def current_user(db: Db, creds: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]) -> User:
    error = HTTPException(401, "Sign in to continue", {"WWW-Authenticate": "Bearer"})
    if not creds:
        raise error
    try:
        user = db.get(User, uuid.UUID(read_token(creds.credentials)))
    except (jwt.InvalidTokenError, ValueError) as exc:
        raise error from exc
    if not user:
        raise error
    return user


CurrentUser = Annotated[User, Depends(current_user)]


def owned(db: Session, model, item_id: uuid.UUID, user: User):
    """404 for both missing and other users' records, so ids are not revealed."""
    item = db.get(model, item_id)
    if not item or item.user_id != user.id:
        raise HTTPException(404, "Not found")
    return item
