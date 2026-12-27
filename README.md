# ResearchMate AI

Ask questions about your research papers and get answers with page citations.

## Features

- User accounts and authentication
- Private PDF library
- Paper deletion with confirmation
- Grounded AI chat with conversation history
- Copy answers and view page-level citations
- Structured paper summaries with keywords
- Side-by-side research paper comparison
- Ask questions across 2 to 5 papers
- Labelled mock data when the backend API is not configured

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, TypeScript, Tailwind CSS 4, Framer Motion |
| Backend | FastAPI, Python, PostgreSQL |
| Database & Migrations | SQLAlchemy, Alembic |
| PDF Processing | PyMuPDF |
| RAG & Retrieval | LangChain Splitters, Sentence Transformers, FAISS |
| AI Model | Google Gemini |

## Architecture

```text
Frontend (src/)
      |
      v
Typed API Layer
      |
      v
Backend (FastAPI)
      |
      +---- API Routes & Authentication
      |
      +---- Paper Management & Ownership
      |
      v
Services
      |
      +---- PDF Processing
      |
      +---- Retrieval Pipeline
      |
      +---- Gemini Integration
      |
      v
PostgreSQL + File Storage
```

## Installation

### Option 1: Docker

1. Navigate to the backend directory:

   ```bash
   cd backend
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

3. Configure the required environment variables.

4. Build and start the application:

   ```bash
   docker compose up --build
   ```

5. Open the frontend:

   ```text
   http://localhost:3000
   ```

### Option 2: Manual Setup

**Prerequisites:**
- PostgreSQL 16
- Python 3.12
- Node.js 22

**1. Create the database**

```bash
createdb researchmate
```

Make sure the database user and credentials match your backend configuration.

**2. Set up the backend**

```bash
cd backend
pip install -r requirements-dev.txt
alembic upgrade head
uvicorn app.main:app
```

**3. Set up the frontend**

In the project root, create a `.env.local` file and configure:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Then run:

```bash
npm install
npm run dev
```

The frontend will be available at `http://localhost:3000`.

## Environment Variables

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | Token signing key (32+ characters) |
| `DATABASE_URL` | PostgreSQL connection URL |
| `POSTGRES_PASSWORD` | Database password |
| `GEMINI_API_KEY` | Google Gemini API key (backend only) |
| `GEMINI_MODEL` | Gemini model configuration |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `PUBLIC_API_URL` | Public API address |
| `NEXT_PUBLIC_API_URL` | API address exposed to the browser; configured at build time |

For production, configure `CORS_ORIGINS` with your actual frontend domain.

## API Documentation

- Interactive API documentation: `/docs`
- Health check: `/api/health`

**API route groups:**

- `/api/auth` — Authentication
- `/api/papers` — Paper management
- `/api/chat` — Chat and conversations
- `/api/research/ask` — Research questions

## RAG Pipeline

ResearchMate AI uses a Retrieval-Augmented Generation (RAG) pipeline to answer questions using uploaded research papers.

1. **PDF Extraction:** Text is extracted and cleaned page by page.
2. **Chunking:** Text is divided into overlapping chunks while preserving page boundaries.
3. **Embedding:** Text chunks are converted into vector embeddings.
4. **Vector Search:** FAISS retrieves relevant chunks using a per-paper index.
5. **Answer Generation:** Gemini generates answers using the retrieved excerpts.
6. **Citations:** Page citations are constructed using stored chunk metadata.

Although citations are generated from retrieved chunks, they may not always be relevant. Users should verify cited passages against the original paper.

The paper comparison feature reuses cached summaries.

## Screenshots

### Dashboard

![ResearchMate AI Dashboard](docs/dashboard.png)

### Research Paper Comparison

![ResearchMate AI Compare](docs/compare.png)

*The comparison screenshot uses mock data.*

## Testing

**Frontend:**

```bash
npm run lint
npm run build
```

**Backend:**

Run tests from the `backend/` directory:

```bash
pytest
```

Use a disposable test database by configuring `DATABASE_URL`. Gemini API calls and embedding generation are faked during testing.

## Deployment Notes

- Deploy both services behind HTTPS.
- Configure an appropriate request-size limit.
- Rate limiting currently uses an in-memory, per-IP approach.
- Configure trusted proxy headers correctly.
- Use a shared rate-limit store when running multiple workers.
- Back up the PostgreSQL database and uploaded files regularly.

## Future Improvements

- Background PDF processing
- Pagination for papers and conversations
- User profile and settings
- Improved onboarding experience
- Toast notifications
- Streaming AI responses
- Regenerate answers and follow-up suggestions
- OCR support for scanned PDFs
- Frontend automated tests

---

**Built by [Yashasvi Tomar](https://github.com/yashasvitomar18)**


## Deployment

Not deployed yet. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the Vercel and Render steps and free-tier limitations.
