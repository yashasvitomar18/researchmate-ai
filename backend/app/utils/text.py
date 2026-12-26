def split_text(text: str, size: int = 1000, overlap: int = 150) -> list[str]:
    step = size - overlap
    return [text[i : i + size] for i in range(0, max(len(text) - overlap, 1), step)] if text else []
