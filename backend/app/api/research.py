import uuid

from fastapi import APIRouter
from pydantic import BaseModel, Field, model_validator

from app.api.deps import CurrentUser, Db, owned
from app.core.ratelimit import limit
from app.models import Paper
from app.services import checker, rag
from app.services.evidence import NUMBER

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


class Need(checker.Requirement):
    name: str = Field(min_length=2, max_length=100)
    value: str = Field(min_length=1, max_length=50)
    unit: str = Field(default="", max_length=12)

    @model_validator(mode="after")
    def numbers(self):
        if self.operator != "includes" and not (NUMBER.fullmatch(self.value.strip()) and self.unit.strip()):
            raise ValueError("Numeric requirements need a plain number and a unit")
        return self


class CheckIn(BaseModel):
    paper_ids: list[uuid.UUID] = Field(min_length=1, max_length=5)
    requirements: list[Need] = Field(min_length=1, max_length=10)


@router.post("/check", dependencies=[limit("ai", 20)])
def check(body: CheckIn, db: Db, user: CurrentUser):
    papers = [owned(db, Paper, i, user) for i in dict.fromkeys(body.paper_ids)]
    return [{"paper_id": p.id, "title": p.title, "results": checker.check(db, p, body.requirements)} for p in papers]
