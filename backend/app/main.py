
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import auth, chat, papers, research
from app.core.config import settings
from app.db.session import engine
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    engine.dispose()


app = FastAPI(title="ResearchMate AI API", lifespan=lifespan)


@app.middleware("http")
async def limit_body(request: Request, call_next):
    length = request.headers.get("content-length", "")

    if length.isdigit() and int(length) > (settings.max_upload_mb + 1) * 1024 * 1024:
        return JSONResponse({"detail": "Request body is too large"}, 413)

    try:
        return await call_next(request)
    except Exception as exc:  # answered here, inside CORS, so the browser can show it
        logging.getLogger(__name__).exception("Unhandled error on %s", request.url.path)
        return JSONResponse({"detail": f"Server error ({type(exc).__name__}). Check the server logs."}, 500)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip().rstrip("/")
        for origin in settings.cors_origins.split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (auth, papers, chat, research):
    app.include_router(module.router, prefix="/api")

app.include_router(chat.message_router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/health/ready")
def ready():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1 FROM users LIMIT 1"))
    except SQLAlchemyError as exc:
        raise HTTPException(503, "Database is not ready") from exc

    return {"status": "ready"}
