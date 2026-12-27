import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Chunk, Paper, PaperFile
from app.services.pdf import PdfError, extract
from app.utils.text import split_pages


def path_for(stored_name: str) -> Path:
    return Path(settings.upload_dir) / stored_name


def stored_file(paper: Paper) -> Path:
    """The PDF on disk, restored from the database if the disk was wiped."""
    path = path_for(paper.stored_name)
    if not path.is_file():
        if not paper.file:
            raise HTTPException(422, "The stored PDF is no longer on the server. Delete this paper and upload it again.")
        path.parent.mkdir(parents=True, exist_ok=True)
        temp = path.with_suffix(f".{uuid.uuid4().hex}.tmp")
        temp.write_bytes(paper.file.data)
        temp.replace(path)  # atomic, so readers never see half a file
    return path


def create_paper(db: Session, user_id: uuid.UUID, file: UploadFile) -> Paper:
    name = Path(file.filename or "").name.replace("\x00", "")[-255:]
    if not name.lower().endswith(".pdf"):
        raise HTTPException(415, "Only .pdf files are accepted")
    limit = settings.max_upload_mb * 1024 * 1024
    data = file.file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, f"PDF must be at most {settings.max_upload_mb} MB")
    if not data.startswith(b"%PDF-"):
        raise HTTPException(415, "The file is not a PDF")
    stored = f"{uuid.uuid4().hex}.pdf"
    path = path_for(stored)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    try:
        doc = extract(path)
        pieces = split_pages(doc.pages)
        paper = Paper(
            user_id=user_id, title=doc.title or name[:-4] or "Untitled", authors=doc.authors or "Unknown authors",
            pages=len(doc.pages), filename=name, stored_name=stored, size_bytes=len(data),
            processing_status="ready" if pieces else "no_text",  # no_text: likely a scan
            file=PaperFile(data=data),
            chunks=[Chunk(page_number=n, chunk_index=i, content=c) for i, (n, c) in enumerate(pieces)],
        )
        db.add(paper)
        db.commit()
    except PdfError as exc:
        path.unlink(missing_ok=True)
        raise HTTPException(422, str(exc)) from exc
    except Exception:
        path.unlink(missing_ok=True)
        raise
    db.refresh(paper)
    return paper
