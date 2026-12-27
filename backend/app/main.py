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
    return await call_next(request)


# Added last so CORS headers also cover early rejections
app.add_middleware(CORSMiddleware, allow_origins=[o.strip().rstrip("/") for o in settings.cors_origins.split(",") if o.strip()],
                   allow_methods=["*"], allow_headers=["Authorization", "Content-Type"])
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
