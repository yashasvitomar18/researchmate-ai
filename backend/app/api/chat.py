import uuid

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.deps import CurrentUser, Db, owned
from app.models import ChatMessage, ChatSession, Paper
from app.core.ratelimit import limit
from app.schemas import MessageIn, MessageOut, SessionIn, SessionOut
from app.services import rag

router = APIRouter(prefix="/chat/sessions", tags=["chat"])


@router.post("", response_model=SessionOut, status_code=201)
def create(body: SessionIn, db: Db, user: CurrentUser):
    owned(db, Paper, body.paper_id, user)
    session = ChatSession(user_id=user.id, paper_id=body.paper_id, title=body.title)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.get("", response_model=list[SessionOut])
def sessions(db: Db, user: CurrentUser):
    query = select(ChatSession).where(ChatSession.user_id == user.id).order_by(ChatSession.created_at.desc())
    return db.scalars(query).all()


@router.get("/{session_id}/messages", response_model=list[MessageOut])
def messages(session_id: uuid.UUID, db: Db, user: CurrentUser):
    owned(db, ChatSession, session_id, user)
    query = (select(ChatMessage).where(ChatMessage.session_id == session_id)
             .options(selectinload(ChatMessage.citations)).order_by(ChatMessage.created_at))
    return db.scalars(query).all()


@router.delete("/{session_id}", status_code=204)
def delete(session_id: uuid.UUID, db: Db, user: CurrentUser):
    db.delete(owned(db, ChatSession, session_id, user))
    db.commit()


message_router = APIRouter(prefix="/chat", tags=["chat"])


@message_router.post("/{session_id}/message", response_model=MessageOut, status_code=201, dependencies=[limit("ai", 20)])
def send(session_id: uuid.UUID, body: MessageIn, db: Db, user: CurrentUser):
    session = owned(db, ChatSession, session_id, user)
    paper = owned(db, Paper, session.paper_id, user)
    return rag.answer(db, session, paper, body.content.strip())
