from dataclasses import dataclass
from pathlib import Path

import re

import pymupdf

from app.core.config import settings


class PdfError(ValueError):
    pass


@dataclass
class Extracted:
    title: str
    authors: str
    pages: list[str]


def clean(text: str | None) -> str:
    text = (text or "").replace("\x00", "").encode("utf-8", "ignore").decode()
    text = re.sub(r"(\w)-\n([a-z])", r"\1\2", text)  # re-join hyphenated line breaks
    text = re.sub(r"[ \t]+", " ", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def extract(path: Path) -> Extracted:
    try:
        with pymupdf.open(path, filetype="pdf") as doc:
            if doc.needs_pass or doc.is_encrypted:
                raise PdfError("Password-protected PDFs are not supported")
            if not 0 < doc.page_count <= settings.max_pages:
                raise PdfError(f"PDF must have 1 to {settings.max_pages} pages")
            meta = doc.metadata or {}
            return Extracted(
                title=clean(meta.get("title"))[:500],
                authors=clean(meta.get("author"))[:500],
                pages=[clean(page.get_text(sort=False)) for page in doc],
            )
    except PdfError:
        raise
    except Exception as exc:  # damaged files raise many types
        raise PdfError("The PDF is corrupted or unreadable") from exc
