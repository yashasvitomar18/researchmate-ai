import time
from collections import defaultdict, deque

from fastapi import Depends, HTTPException, Request

hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)


def limit(name: str, maximum: int, seconds: int = 60):
    """Per-IP sliding window. In memory: one process only; use a shared store to scale."""
    def check(request: Request) -> None:
        now = time.monotonic()
        window = hits[(name, request.client.host if request.client else "?")]
        while window and window[0] <= now - seconds:
            window.popleft()
        if len(window) >= maximum:
            raise HTTPException(429, "Too many requests. Wait a minute and try again.", {"Retry-After": str(seconds)})
        window.append(now)

    return Depends(check)
