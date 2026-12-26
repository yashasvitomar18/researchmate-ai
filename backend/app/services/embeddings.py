from functools import lru_cache

import numpy as np

from app.core.config import settings


@lru_cache(maxsize=1)
def model():
    from sentence_transformers import SentenceTransformer  # heavy import, loaded on first use

    return SentenceTransformer(settings.embedding_model)


def encode(texts: list[str]) -> np.ndarray:
    return np.asarray(model().encode(texts, normalize_embeddings=True), dtype="float32")
