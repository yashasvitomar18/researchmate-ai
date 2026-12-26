# ResearchMate AI (frontend)
`npm install && npm run dev`

Runs on mock data when `NEXT_PUBLIC_API_URL` is empty. Copy `.env.example` to `.env.local` to point at a FastAPI server; routes are defined in `src/lib/api/index.ts` (CORS and authentication are not handled yet).

Backend setup: see [backend/README.md](backend/README.md). Chat replies are still mocked.
