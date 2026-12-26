from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import auth, chat, papers, research
from app.core.config import settings

app = FastAPI(title="ResearchMate AI API")


@app.middleware("http")
async def limit_body(request: Request, call_next):
    length = request.headers.get("content-length", "")
    if length.isdigit() and int(length) > (settings.max_upload_mb + 1) * 1024 * 1024:
        return JSONResponse({"detail": "Request body is too large"}, 413)
    return await call_next(request)


# Added last so CORS headers also cover early rejections
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins.split(","),
                   allow_methods=["*"], allow_headers=["Authorization", "Content-Type"])
for module in (auth, papers, chat, research):
    app.include_router(module.router, prefix="/api")
app.include_router(chat.message_router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok"}
