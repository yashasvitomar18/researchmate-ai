# ResearchMate AI API

Docker: `cp .env.example .env`, set real values (URL-safe password), then `docker compose up --build`. Docs at http://localhost:8000/docs.

Local: `pip install -r requirements-dev.txt`, `alembic upgrade head`, `uvicorn app.main:app --reload`.

Tests: point `DATABASE_URL` at a disposable database (tables are dropped), then `pytest`.

Then set `NEXT_PUBLIC_API_URL=http://localhost:8000/api` in the frontend's `.env.local`.
