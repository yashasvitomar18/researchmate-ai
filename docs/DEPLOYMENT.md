# Deployment

Nothing is deployed yet.

## Architecture
Browser → Vercel (Next.js, repository root) → Render (FastAPI, `backend/`) → Render PostgreSQL and the Gemini API.

## Steps
1. Create a Gemini API key in Google AI Studio on a project without billing.
2. Render: New → Blueprint → this repository. Enter `GEMINI_API_KEY`; set `CORS_ORIGINS` to a placeholder for now. Migrations run at startup.
3. Vercel: import the repository (root directory `./`). Set `NEXT_PUBLIC_API_URL=https://<api>.onrender.com/api` and deploy.
4. Render: set `CORS_ORIGINS=https://<app>.vercel.app` and redeploy.
5. Check `https://<api>.onrender.com/api/health/ready`, then run the checklist below.

## Live test checklist (all untested until run)
Register, log in, upload, wait for "Ready for chat", ask a question, check the cited page, summarise, compare two papers, delete one, confirm it is gone.

## Known limitations on free tiers
- The API sleeps after 15 idle minutes; the next request can take about a minute.
- Uploaded PDFs are lost on restart. Indexed chat keeps working (vectors are in PostgreSQL), but new summaries and re-indexing need a re-upload.
- The free database expires after 30 days.
- Free-tier Gemini inputs may be used by Google. Do not upload confidential papers.
- Per-IP rate limits trust the proxy header, which a client can forge.
