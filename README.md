# ManeX (AI Video Editing Platform)

## Overview
**ManeX** (also stylized as **ManeFX**) is an **AI-powered video editing app** that lets users automatically transform their raw videos into professional, stylized edits using advanced machine-learning models.

The platform combines **AI style transfer**, **color grading**, and **platform integration** to simplify the entire editing workflow.

---

## Core Functionality
1. **User Login & Account Linking**
   - Secure login using **YouTube** or **TikTok** accounts.
   - Displays user’s uploaded/published videos after login.

2. **Video Selection & Reference Matching**
   - Users select a YouTube/TikTok video or upload a custom reference clip.
   - AI analyzes reference video style (color tone, editing flow, pacing, lighting).

3. **AI Video Processing**
   - Users upload a **raw video** (unedited footage).
   - The app applies the reference video’s **style and tone** using AI tools like **RunwayML** or **VO3**.

4. **Smart Preview & Export**
   - Preview the processed clip.
   - Export optimized versions for **YouTube Shorts**, **TikTok**, or **Instagram Reels**.

5. **Optional AI Enhancements**
   - Text prompts for creative direction (“make it cinematic”).
   - Auto captions, music synchronization, and AI transitions.

---

## Technical Overview
- **Frontend:** Lightweight Node-powered static site that checks backend health
- **Backend:** Node.js prototype server using native `http`
- **Integrations:** YouTube API, TikTok API, RunwayML or VO3
- **Storage:** AWS S3, Firebase, or similar

The repository contains a backend health endpoint plus a minimal frontend preview that pings the backend so both services can be exercised locally without third-party packages.

---

## Setup Steps

### 1️⃣ Install dependencies
No external packages are required for the current prototype. Ensure you have Node.js 18+ installed.

### 2️⃣ Configure Environment Variables
Create a `.env` file in the project root (or export the variables manually) so the health checks and future integrations can validate connectivity:

```bash
YOUTUBE_CLIENT_ID=your_youtube_client_id
YOUTUBE_CLIENT_SECRET=your_youtube_client_secret
TIKTOK_CLIENT_KEY=your_tiktok_client_key
RUNWAYML_API_KEY=your_runwayml_api_key
STORAGE_BUCKET=your_storage_bucket_name
```

### 3️⃣ Run both development servers
Use the combined development script to launch the backend API and the static frontend preview. The orchestrator will first confirm
that the expected ports are free before starting either server:

```bash
npm run dev
```

When the orchestrator starts you’ll see the local URLs printed to the console:

- Backend: `http://localhost:5000` (configurable via `PORT`)
  - `GET /health` – Returns uptime, environment status (including which variables are missing and whether a `.env` file is present), and the URL the backend is serving.
- Frontend preview: `http://localhost:4173` (configurable via `FRONTEND_PORT`)
  - Automatically calls the backend health endpoint, surfaces the human-readable status, and shows the raw JSON payload for debugging.

If you override `PORT`, the frontend automatically targets the matching backend URL. Set `FRONTEND_BACKEND_URL` only when you need the preview client to point at an entirely different backend.

Use `Ctrl+C` (or send `SIGTERM`) to stop the dev servers. The orchestrator will gracefully terminate both the backend and frontend processes.

If a port is already in use, the script reports which port is blocked and suggests using tools such as `lsof -i:<PORT>` followed by
`kill -9 <PID>` to free it before retrying.

### 4️⃣ View what’s running
Once the servers report their URLs in the terminal, you can let the helper script surface the links (and even open your browser automatically):

```bash
npm run view
```

The script verifies that both services are responding, prints the URLs, and attempts to open the frontend preview in your default browser. Set `VIEW_NO_OPEN=1` if you prefer to copy the URL manually.

Prefer to handle it yourself? Open the URLs directly:

- **Backend health JSON:** <http://localhost:5000/health>
  - Shows uptime, loaded environment variables, and the URL the backend is serving. Replace `5000` with your custom `PORT`.
- **Frontend preview page:** <http://localhost:4173>
  - Renders the backend health summary and the raw payload so you can visually confirm the connection. Replace `4173` with your custom `FRONTEND_PORT`.

Prefer a command-line check? Use `curl` against the health endpoint:

```bash
curl http://localhost:5000/health | jq
```

If `jq` isn’t available you can omit it and still inspect the JSON output. The `statusText` field should read **"All required environment variables are present"** when everything is configured correctly.

### 5️⃣ Run environment validation
```bash
npm run lint
```

This executes `scripts/check-env.js`, warning about any missing credentials that future integrations will require.

---

## Vision
ManeX makes high-end video editing accessible to everyone — creators, small businesses, and entrepreneurs — by replacing hours of editing with one intelligent workflow. It’s part of the growing Mane ecosystem, uniting creativity, automation, and branding under one AI-driven platform.
