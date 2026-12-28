import logging
from collections.abc import Iterator
from contextlib import contextmanager
from typing import TypeVar

import httpx
from fastapi import HTTPException
from google import genai
from google.genai import errors, types
from pydantic import BaseModel

from app.core.config import settings

T = TypeVar("T", bound=BaseModel)
log = logging.getLogger(__name__)


@contextmanager
def gemini() -> Iterator[genai.Client]:
    """A Gemini client whose failures become safe HTTP errors."""
    if not settings.gemini_api_key:
        raise HTTPException(503, "AI is not configured. Set GEMINI_API_KEY on the server.")
    try:
        with genai.Client(api_key=settings.gemini_api_key.get_secret_value(),
                          http_options=types.HttpOptions(timeout=settings.gemini_timeout_seconds * 1000)) as client:
            yield client
    except errors.APIError as exc:
        log.warning("Gemini API error %s", exc.code)  # code only: messages may echo input
        if exc.code == 429:
            raise HTTPException(429, "The AI service quota or rate limit was reached. Try again later.") from exc
        raise HTTPException(502, f"The AI service returned an error ({exc.code} {exc.status}).") from exc
    except httpx.TimeoutException as exc:
        raise HTTPException(504, "The AI service timed out.") from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(502, "The AI service gave no usable response.") from exc


def _generate(model: str, system: str, prompt: str, schema: type[T]) -> T:
    with gemini() as client:
        response = client.models.generate_content(
            model=model, contents=prompt,
            config=types.GenerateContentConfig(system_instruction=system, response_mime_type="application/json", response_schema=schema))
        return schema.model_validate_json(response.text or "")


def generate(system: str, prompt: str, schema: type[T]) -> T:
    try:
        return _generate(settings.gemini_model, system, prompt, schema)
    except HTTPException as exc:
        if exc.status_code not in (429, 502, 504):
            raise
        log.warning("%s failed (%s); trying %s", settings.gemini_model, exc.detail, settings.gemini_fallback_model)
        return _generate(settings.gemini_fallback_model, system, prompt, schema)
