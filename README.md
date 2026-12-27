# ResearchMate AI

An AI-powered research paper assistant that helps researchers explore, understand, and compare academic papers using Retrieval-Augmented Generation (RAG). Upload PDFs, ask questions, generate structured summaries, and get answers with page-level citations.

**Live Demo:** [ResearchMate AI](https://researchmate-ai-theta-sandy.vercel.app/)

**Backend API:** [FastAPI Backend](https://researchmate-ai-25qh.onrender.com/)

---

## Features

- User registration and authentication with email/password and Google Sign-In
- Private PDF library with user-specific paper ownership
- PDF upload, processing, and deletion with confirmation
- AI-powered question answering grounded in uploaded research papers
- Conversation history and copyable AI responses
- Page-level citations for retrieved information
- Structured paper summaries with keywords
- Side-by-side research paper comparison
- Cross-paper questions across 2–5 research papers
- Labelled mock data when the backend API is not configured

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, TypeScript, Tailwind CSS 4, Framer Motion |
| Backend | FastAPI, Python |
| Database | PostgreSQL, SQLAlchemy, Alembic |
| PDF Processing | PyMuPDF |
| RAG & Retrieval | LangChain Text Splitters, Sentence Transformers, FAISS |
| AI Model | Google Gemini |
| Authentication | JWT, Password Hashing, Google Sign-In |
| Deployment | Vercel, Render |
| Containerization | Docker |

## Architecture

```text
Frontend (Next.js)
       |
       v
Typed API Layer
       |
       v
FastAPI Backend
       |
       +---- Authentication & User Management
       |
       +---- Paper Management & Ownership
       |
       v
Service Layer
       |
       +---- PDF Extraction & Processing
       |
       +---- Text Chunking & Embeddings
       |
       +---- FAISS Vector Retrieval
       |
       +---- Gemini Answer Generation
       |
       v
PostgreSQL + File Storage
```

## RAG Pipeline

ResearchMate AI uses Retrieval-Augmented Generation to provide answers grounded in uploaded research papers.

1. **PDF Extraction:** Extracts and cleans text page by page using PyMuPDF.
2. **Chunking:** Splits extracted text into overlapping chunks while preserving page boundaries.
3. **Embedding:** Converts text chunks into vector embeddings using Sentence Transformers.
4. **Vector Search:** Uses FAISS to retrieve relevant chunks from paper-specific indexes.
5. **Answer Generation:** Uses Google Gemini to generate answers based on retrieved excerpts.
6. **Citations:** Uses stored chunk metadata to construct page-level citations.

*Note: Citations are generated from retrieved chunks but may not always be relevant. Users should verify cited passages against the original paper.*

The paper comparison feature reuses cached summaries.

## Installation

### Prerequisites

- Python 3.12
- Node.js 22
- PostgreSQL 16
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/yashasvitomar18/researchmate-ai.git
cd researchmate-ai
```

### 2. Configure the Backend

```bash
cd backend
pip install -r requirements-dev.txt
```

Create a `.env` file using `.env.example` and configure the required environment variables.

Run database migrations:

```bash
alembic upgrade head
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

### 3. Configure the Frontend

From the project root, create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Install dependencies and start the frontend:

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Docker Setup

Alternatively, use Docker Compose:

```bash
docker compose up --build
```

## Environment Variables

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | JWT token signing key (32+ characters) |
| `DATABASE_URL` | PostgreSQL connection URL |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GEMINI_MODEL` | Gemini model configuration |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `NEXT_PUBLIC_API_URL` | Backend API URL exposed to the frontend |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google Sign-In client ID for the frontend |

Never commit `.env` or expose API keys and secrets in the repository.

## API Documentation

- **Interactive API Docs:** `/docs`
- **Health Check:** `/api/health`
- **Readiness Check:** `/api/health/ready`

### API Route Groups

| Endpoint | Purpose |
|---|---|
| `/api/auth` | Registration, login, Google authentication |
| `/api/papers` | Paper upload and management |
| `/api/chat` | Chat sessions and conversations |
| `/api/research/ask` | Research questions |

## Screenshots

### Dashboard

![ResearchMate AI Dashboard](docs/dashboard.png)

### Research Paper Comparison

![ResearchMate AI Compare](docs/compare.png)

*The comparison screenshot uses mock data.*

## Testing

**Frontend**

```bash
npm run lint
npm run build
```

**Backend**

Run from the `backend/` directory:

```bash
pytest
```

Use a disposable test database by configuring `DATABASE_URL`. Gemini API calls and embedding generation are faked during testing.

## Deployment

ResearchMate AI is deployed using:

| Component | Platform | URL |
|---|---|---|
| Frontend | Vercel | [Live Application](https://researchmate-ai-theta-sandy.vercel.app/) |
| Backend | Render | [Backend API](https://researchmate-ai-25qh.onrender.com/) |
| API Documentation | Render | [Swagger UI](https://researchmate-ai-25qh.onrender.com/docs) |

Production configuration includes HTTPS, frontend-backend CORS configuration, environment-based secrets, and PostgreSQL connectivity.

**Deployment considerations:**
- Render free-tier services may experience cold starts.
- Rate limiting currently uses an in-memory, per-IP approach.
- Uploaded files and database records require regular backups.
- A shared rate-limit store is recommended for multi-worker deployments.

## Future Improvements

- Background PDF processing
- Research gap identification and discovery
- OCR support for scanned PDFs
- Pagination for papers and conversations
- User profile and settings
- Streaming AI responses
- Regenerate answers and follow-up suggestions
- Frontend automated testing
- Improved onboarding and notifications

---

**Built by [Yashasvi Tomar](https://github.com/yashasvitomar18)**

[GitHub Repository](https://github.com/yashasvitomar18/researchmate-ai) · [Live Demo](https://researchmate-ai-theta-sandy.vercel.app/)

## Design check
State requirements, pick datasheets and get pass, fail, unverified or not stated for each. Gemini only locates values; code confirms each number is on the cited page and compares it. "Show on page" highlights the evidence. Test conditions are not checked.
