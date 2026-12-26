# ResearchMate AI
Ask questions about your research papers and get answers with page citations.

## Features
Accounts, private PDF library, deletion with confirmation, grounded chat with history and copy, structured summaries with keywords, side-by-side comparison, and questions across 2 to 5 papers. Without an API URL the frontend runs on labelled mock data.

## Tech stack
Next.js 16, TypeScript, Tailwind CSS 4, Framer Motion. FastAPI, PostgreSQL, SQLAlchemy, Alembic. PyMuPDF, LangChain splitters, Sentence Transformers, FAISS, Gemini.

## Architecture
`src/` (UI, typed API layer) → `backend/app/api` (routes, auth, ownership) → `services` (PDF, retrieval, Gemini) → PostgreSQL and file storage.

## Installation
Docker: `cd backend && cp .env.example .env`, edit it, `docker compose up --build`, open http://localhost:3000.

Manual: PostgreSQL 16, Python 3.12, Node 22.
1. `createdb researchmate` (with a matching user).
2. In `backend/`: `pip install -r requirements-dev.txt`, `alembic upgrade head`, `uvicorn app.main:app`.
3. In the root: set `NEXT_PUBLIC_API_URL=http://localhost:8000/api` in `.env.local`, `npm install`, `npm run dev`.

## Environment
| Variable | Purpose |
|---|---|
| `SECRET_KEY` | Token signing, 32+ characters |
| `DATABASE_URL`, `POSTGRES_PASSWORD` | Database |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | AI (backend only) |
| `CORS_ORIGINS` | Comma-separated frontend origins; set to your domain in production |
| `PUBLIC_API_URL` / `NEXT_PUBLIC_API_URL` | API address seen by the browser, fixed at build time |

## API
Interactive docs at `/docs`; health check at `/api/health`. Groups: `/api/auth`, `/api/papers`, `/api/chat`, `/api/research/ask`.

## RAG pipeline
Text is extracted and cleaned per page, split into overlapping chunks that never cross pages, embedded once, and searched with a per-paper FAISS index. Gemini sees only retrieved excerpts and returns source numbers; citations are built from stored chunks. Citations can still be irrelevant, so check them. The comparison table reuses cached summaries.

## Screenshots
![Dashboard](docs/dashboard.png)
![Compare (mock data)](docs/compare.png)

## Tests
`npm run lint && npm run build`; in `backend/`, `pytest` with `DATABASE_URL` pointing at a disposable database. Gemini and embeddings are faked.

## Deployment notes
Put both services behind HTTPS with a request size limit. Rate limits are in memory and per IP, so configure trusted proxy headers and use a shared store for multiple workers. Back up the database and uploads.

## Future improvements
Background processing, pagination, profile and settings, onboarding, toasts, streaming, regenerate and follow-up suggestions, OCR, frontend tests.
