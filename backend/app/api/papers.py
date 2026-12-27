import uuid

from fastapi import APIRouter, HTTPException, Query, Response, UploadFile
from sqlalchemy import select

from app.api.deps import CurrentUser, Db, owned
from app.core.ratelimit import limit
from app.models import Paper
from app.schemas import PaperOut, StatusOut, SummaryOut
from app.services import evidence, rag
from app.services.papers import create_paper, path_for, stored_file

router = APIRouter(prefix="/papers", tags=["papers"])


@router.post("/upload", response_model=PaperOut, status_code=201, dependencies=[limit("upload", 10)])
def upload(file: UploadFile, db: Db, user: CurrentUser):
    return create_paper(db, user.id, file)


@router.get("", response_model=list[PaperOut])
def list_papers(db: Db, user: CurrentUser):
    return db.scalars(select(Paper).where(Paper.user_id == user.id).order_by(Paper.created_at.desc())).all()


@router.get("/{paper_id}", response_model=PaperOut)
def get_paper(paper_id: uuid.UUID, db: Db, user: CurrentUser):
    return owned(db, Paper, paper_id, user)


@router.delete("/{paper_id}", status_code=204)
def delete_paper(paper_id: uuid.UUID, db: Db, user: CurrentUser):
    paper = owned(db, Paper, paper_id, user)
    db.delete(paper)
    db.commit()
    path_for(paper.stored_name).unlink(missing_ok=True)
    rag.forget(paper_id)


@router.get("/{paper_id}/status", response_model=StatusOut)
def status(paper_id: uuid.UUID, db: Db, user: CurrentUser):
    return rag.status(db, owned(db, Paper, paper_id, user))


@router.post("/{paper_id}/process", response_model=StatusOut, dependencies=[limit("process", 20)])
def process(paper_id: uuid.UUID, db: Db, user: CurrentUser):
    paper = owned(db, Paper, paper_id, user)
    rag.index(db, paper)
    return rag.status(db, paper)


@router.get("/{paper_id}/summary", response_model=SummaryOut, dependencies=[limit("summary", 30)])
def summary(paper_id: uuid.UUID, db: Db, user: CurrentUser):
    return rag.summarise(db, owned(db, Paper, paper_id, user))


@router.get("/{paper_id}/pages/{number}", dependencies=[limit("page", 60)])
def page_image(paper_id: uuid.UUID, number: int, db: Db, user: CurrentUser,
               quote: str = Query("", max_length=400), label: str = Query("", max_length=100)):
    paper = owned(db, Paper, paper_id, user)
    if not 1 <= number <= paper.pages:
        raise HTTPException(404, "Page not found")
    path = stored_file(paper)
    return Response(evidence.render(path, number, quote, label), media_type="image/png", headers={"Cache-Control": "private, no-store"})
