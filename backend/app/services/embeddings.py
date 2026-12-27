from functools import lru_cache

import numpy as np
from google.genai import types

from app.core.config import settings
from app.services import llm


@lru_cache(maxsize=1)
def model():
    from sentence_transformers import SentenceTransformer  # heavy import, loaded on first use

    return SentenceTransformer(settings.embedding_model)


def _remote(texts: list[str]) -> np.ndarray:
    vectors: list[list[float]] = []
    with llm.gemini() as client:
        for start in range(0, len(texts), 100):  # API batch limit
            result = client.models.embed_content(model=settings.gemini_embedding_model, contents=texts[start : start + 100],
                                                 config=types.EmbedContentConfig(output_dimensionality=768))
            vectors += [e.values for e in result.embeddings]
    matrix = np.asarray(vectors, dtype="float32")
    return matrix / np.linalg.norm(matrix, axis=1, keepdims=True)  # truncated vectors are not unit length


def encode(texts: list[str]) -> np.ndarray:
    if settings.embedding_provider == "gemini":
        return _remote(texts)
    return np.asarray(model().encode(texts, normalize_embeddings=True), dtype="float32")
