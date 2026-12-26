import uuid

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.api.deps import CurrentUser, Db, owned
from app.core.ratelimit import limit
from app.models import Paper
from app.services import rag

router = APIRouter(prefix="/research", tags=["research"])


class Question(BaseModel):
    paper_ids: list[uuid.UUID] = Field(min_length=2, max_length=5)
    question: str = Field(min_length=3, max_length=2000)


class Source(BaseModel):
    paper_id: uuid.UUID
    title: str
    page_number: int
    excerpt: str


class Reply(BaseModel):
    answer: str
    citations: list[Source]


@router.post("/ask", response_model=Reply, dependencies=[limit("ai", 20)])
def ask(body: Question, db: Db, user: CurrentUser):
    # ownership of every paper is checked before any retrieval
    papers = [owned(db, Paper, i, user) for i in dict.fromkeys(body.paper_ids)]
    return rag.ask_across(db, papers, body.question)
