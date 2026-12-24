# Email Support Classifier

Project setup for a React + Vite frontend and Node.js + Express backend.

## Run locally

```bash
npm install
npm install --prefix client
npm install --prefix server
npm run dev
```

The frontend runs at http://127.0.0.1:5173 and the API runs at http://127.0.0.1:3000. Copy `.env.example` to the project-root `.env` and set `GROQ_API_KEY` there. The backend scripts load that file, and the key is read only by the backend.

Ticket records are stored in `server/data/tickets.json`. The backend creates it on first use with the dashboard’s sample tickets, then keeps it across server restarts.

## API

- `GET /api/health` — backend health check.
- `GET /api/tickets` — list tickets in newest first order.
- `POST /api/tickets` — create a ticket with `customer`, `email`, `subject`, and `message` fields.
- `PATCH /api/tickets/:id` — update `status` to `Open`, `In Progress`, or `Resolved`.

The frontend uses Vite’s `/api` proxy in development. Direct browser API requests are restricted to the origins in `CLIENT_ORIGIN`.

Use the AI mode selector in the dashboard header to switch between Live AI (Groq) and Demo Mode. Demo Mode uses deterministic sample classifications and response drafts and does not require a Groq API key. Demo-generated classifications and drafts are labeled `Demo Data`. Switching to Demo Mode also retries tickets with pending, failed, or missing classifications. The mode resets to Live AI when the backend restarts.

AI mode API routes:

- `GET /api/ai-mode` — return the current mode and whether a backend Groq key is configured.
- `PATCH /api/ai-mode` — set `mode` to `live` or `demo`.

Run live classification checks against six sample ticket messages after setting `GROQ_API_KEY`:

```bash
npm run test:classification --prefix server
```
