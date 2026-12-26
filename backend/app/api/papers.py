import uuid

from fastapi import APIRouter, HTTPException, UploadFile
from sqlalchemy import select

from app.api.deps import CurrentUser, Db, owned
from app.models import Paper
from app.schemas import PaperOut, SummaryOut
from app.services.papers import create_paper, path_for

router = APIRouter(prefix="/papers", tags=["papers"])


@router.post("/upload", response_model=PaperOut, status_code=201)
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


@router.get("/{paper_id}/summary", response_model=SummaryOut)
def summary(paper_id: uuid.UUID, db: Db, user: CurrentUser):
    paper = owned(db, Paper, paper_id, user)
    if not paper.summary:  # generation arrives with the AI phase
        raise HTTPException(404, "No summary has been generated for this paper")
    return SummaryOut(paper_id=paper.id, summary=paper.summary)
