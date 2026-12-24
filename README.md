# Email Support Classifier

Project setup for a React + Vite frontend and Node.js + Express backend.

## Run locally

### 1. Install dependencies

```bash
npm install
npm install --prefix client
npm install --prefix server
```

### 2. Configure the environment

Copy `.env.example` to the project-root `.env` and add your `GROQ_API_KEY`.

The API key is accessed only by the backend.

### 3. Start the application

Open two terminal windows.

**Terminal 1 – Backend**

```bash
npm run dev --prefix server
```

**Terminal 2 – Frontend**

```bash
npm run dev --prefix client
```

### 4. Open the application

- Frontend: http://127.0.0.1:5173
- Backend API: http://127.0.0.1:3000

Demo Mode works without a Groq API key.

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
