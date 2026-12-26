from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader

from app.core.config import settings


class PdfError(ValueError):
    pass


@dataclass
class Extracted:
    title: str
    authors: str
    pages: list[str]


def extract(path: Path) -> Extracted:
    try:
        reader = PdfReader(path)
        if reader.is_encrypted:
            raise PdfError("Password-protected PDFs are not supported")
        count = len(reader.pages)
        if not 0 < count <= settings.max_pages:
            raise PdfError(f"PDF must have 1 to {settings.max_pages} pages")
        # PostgreSQL text cannot hold NUL; surrogates cannot be encoded
        clean = lambda s: str(s or "").replace("\x00", "").encode("utf-8", "ignore").decode().strip()
        meta = reader.metadata
        return Extracted(
            title=clean(meta.title if meta else "")[:500],
            authors=clean(meta.author if meta else "")[:500],
            pages=[clean(page.extract_text()) for page in reader.pages],
        )
    except PdfError:
        raise
    except Exception as exc:  # pypdf raises many types on damaged files
        raise PdfError("The PDF is corrupted or unreadable") from exc
