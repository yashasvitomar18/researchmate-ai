from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.core.config import settings


def split_pages(pages: list[str]) -> list[tuple[int, str]]:
    """Chunk each page separately so every chunk has one exact page number."""
    splitter = RecursiveCharacterTextSplitter(chunk_size=settings.chunk_size, chunk_overlap=settings.chunk_overlap)
    return [(number, part) for number, text in enumerate(pages, 1) for part in splitter.split_text(text)]
