<div align="center">

# Helios Studio

### Automated YouTube Shorts Engine, Analytics & Channel Operations Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Gemini](https://img.shields.io/badge/Google_Gemini_2.5-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![YouTube](https://img.shields.io/badge/YouTube_API-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://developers.google.com/youtube)

*Discover viral Shorts candidates, synthesize high-retention 9:16 videos with AI narration and animated subtitles, auto-reply to comments, and manage live channel uploads from one glassmorphic console.*

</div>

---

## Core Pages & Capabilities

Helios Studio is organized into 5 focused views:

| Page | Route | What It Does |
|---|---|---|
| **Dashboard** | `/dashboard` | Live YouTube channel telemetry (`Subscribers`, `Total Views`, `Total Uploads`, `Top Short`), interactive dual-series SVG **Performance Trend Chart**, recent Shorts & copyright/claim audit table, Gemini next-Short idea suggestions with 1-click auto-post, paginated compilation history, and a demo sandbox mode. |
| **Autopost Automation** | `/autopost` | **Single-Post Viral Autopost**: scans recent Shorts across Gemini-generated trending niches, ranks candidates with a `0–100` viral potential score (views, comment-weighted engagement, recency, and `18–42s` duration fit), generates & refines a `48–70` word looping script, renders `1080×1920` video with mood-matched music & Edge TTS, enriches SEO tags/category, publishes 1 Short to YouTube, auto-likes + posts a discussion comment, clears the live console, and stops automatically. Includes a live stage progress bar and paginated upload history. |
| **Auto Reply** | `/comments` | Background YouTube comment monitor and responder with Gemini 2.5 AI tone presets, keyword trigger rules (`template` or `ai`), attachable subscribe CTA, manual reply drafting/editing, and execution history log. |
| **Delete Shorts** | `/delete_shorts` | Live channel Shorts audit and cleanup manager with search, view-count & age filters, auto-select underperforming Shorts (`>7d`, `<500` views), single/bulk live YouTube deletion, and local rendered file cleanup. |
| **Settings** | `/settings` | Dynamic configuration for Gemini, Pexels, Replicate, and Google OAuth credentials, one-click YouTube OAuth channel linking, and database/media reset. |

---

## Viral Autopost Pipeline

```mermaid
graph LR
    A[Channel Winners Cache] --> B[Gemini Trending Topics]
    B --> C[YouTube Recent Shorts Scan <=65s]
    C --> D[Composite Viral Scorer 0-100]
    D --> E[Script + 48-70w Quality Gate]
    E --> F[Edge TTS + Pexels 9:16 + Subtitles + Music]
    F --> G[SEO Metadata + YouTube Upload]
    G --> H[Auto-Like + Pinned Comment]
    H --> I[Clear Console & Stop]
```

### Viral Format Styles Supported by Autopost
- **Geopolitical News** & **Trading / Financial Market Alerts**
- **Meme News**, **POV Comedy**, & **Meme Reactions**
- **Dark History & Unsolved Mysteries**
- **Dark Psychology Hacks**
- **Would You Rather / Survival Dilemmas**
- **Sci-Fi "What If?" Scenarios**
- **Reddit-Style Story Plot Twists**
- **Kids & Family Curiosity / Brain Riddles**

---

## Architecture

```text
videogenerater/
├── backend/                          # Python FastAPI server (port 8000)
│   ├── app/
│   │   ├── main.py                   # FastAPI entrypoint, CORS, comment worker startup
│   │   ├── config.py                 # Env vars, paths, YouTube categories
│   │   ├── models.py                 # Pydantic request schemas
│   │   ├── routers/
│   │   │   ├── automation.py         # /api/automation/* (start, stop, status, clear-logs)
│   │   │   ├── comments.py           # /api/comments/* (sync, AI draft, reply, rules, bot toggle)
│   │   │   ├── settings.py           # /api/status, /api/settings, /api/database/reset
│   │   │   ├── video.py              # /api/video/* (jobs, history, delete, suggest-ideas, auto-generate-post)
│   │   │   └── youtube.py            # /api/youtube/* (OAuth, channel, all-shorts, single/batch delete)
│   │   └── services/
│   │       ├── ai_service.py         # Gemini 2.5 Flash scripts, pacing refinement, SEO, keywords, replies
│   │       ├── automation_worker.py  # Single-post viral scorer, progress tracker, resilient runner
│   │       ├── comment_worker.py     # Background comment polling & auto-reply loop
│   │       ├── youtube_service.py    # YouTube Data API v3 + public Shorts fallback
│   │       ├── db/                   # SQLite persistence (history, jobs, comments, automation state)
│   │       └── video/                # MoviePy 9:16 compiler, Edge TTS speech, animated subtitles
│   ├── assets/
│   │   ├── music/                    # Mood tracks (dark_mystery.wav, suspense_tension.wav, upbeat_viral.wav)
│   │   └── subscribe.png
│   ├── .env                          # API keys (ignored by git)
│   ├── requirements.txt
│   └── output/                       # Compiled MP4 Shorts
│
├── frontend/                         # React 19 + Vite 8 + Tailwind CSS 3 (port 5173)
│   ├── src/
│   │   ├── App.tsx                   # 5-route shell, global status & background job widget
│   │   ├── index.css                 # Glassmorphism design tokens & accessibility styles
│   │   ├── hooks/
│   │   │   └── useAntigravityMotion.ts # GSAP ScrollTrigger staggered grid & entrance hooks
│   │   ├── components/
│   │   │   ├── Sidebar.tsx           # Floating glass navigation rail + mobile drawer
│   │   │   ├── PageShell.tsx         # Page frame + scroll container
│   │   │   ├── PageHeader.tsx        # Top bar + breadcrumbs
│   │   │   ├── SpatialBackground.tsx # Slate/emerald ambient backdrop & 3D floor grid
│   │   │   ├── TiltCard.tsx          # 3D perspective hover card
│   │   │   ├── IsometricStage.tsx    # Interactive 3D pipeline stack
│   │   │   ├── PerformanceTrendChart.tsx # Accessible SVG Views + Engagement chart
│   │   │   ├── NavItem.tsx
│   │   │   └── StatusIndicator.tsx
│   │   └── pages/
│   │       ├── Dashboard.tsx
│   │       ├── AutopostAutomation.tsx
│   │       ├── AutoReplyComments.tsx
│   │       ├── DeleteShorts.tsx
│   │       └── Settings.tsx
│   └── package.json
│
├── design-system/helios-studio/      # Persisted UI/UX Pro Max tokens & MASTER.md
├── run_servers.py                    # Launches FastAPI backend + Vite frontend
├── start.bat                         # Windows one-click launcher
└── database.db                       # SQLite persistent database (ignored by git)
```

---

## Quick Start

### Prerequisites
- **Python 3.10+** with `pip`
- **Node.js 18+** with `npm`
- **ImageMagick** (required by MoviePy for text/subtitle rendering)

### 1. Install Dependencies

**Backend:**
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
```

**Frontend:**
```bash
cd frontend
npm install
```

### 2. Configure API Keys

Configure keys in `backend/.env` or directly in the **Settings** page (`/settings`):

```env
GEMINI_API_KEY=your_gemini_key
PEXELS_API_KEY=your_pexels_key
REPLICATE_API_TOKEN=your_replicate_token   # Optional
```

For YouTube channel analytics, autoposting, comment replies, and live Shorts deletion, add your **Google OAuth Client ID & Secret** in **Settings** (with redirect URI `http://localhost:8000/api/youtube/callback`) and click **Link My YouTube Channel**.

### 3. Run Helios Studio

**Windows One-Click:**
```bash
start.bat
```

**Manual Launcher:**
```bash
python run_servers.py
```

- **Backend API:** `http://localhost:8000` (Docs at `http://localhost:8000/docs`)
- **Frontend UI:** `http://localhost:5173`

---

## Tech Stack

### Backend
- **FastAPI** & **Uvicorn**: REST API and background workers
- **Google Gemini 2.5 Flash** (`google-genai`): Trending keyword discovery, viral script generation, word-count pacing refinement, YouTube SEO metadata, and comment replies
- **MoviePy**, **Pillow**, & **Edge TTS**: Automated `1080×1920` vertical compilation, neural voiceover, word-highlighted subtitles, emoji overlays, and mood-matched audio mixing
- **YouTube Data API v3**: OAuth2, channel telemetry, Shorts search/upload/deletion, and comment management
- **SQLite**: Persistent automation state, live progress/logs, duplicate shield, comment rules, and video history

### Frontend
- **React 19**, **TypeScript**, & **Vite 8**
- **Tailwind CSS 3**: Dark Glassmorphism UI (`Fira Code` + `Fira Sans`, `#0F172A` slate surface, `#22C55E` emerald accents)
- **GSAP + ScrollTrigger** & **Phosphor Icons** (`@phosphor-icons/react`): Hardware-accelerated motion with `prefers-reduced-motion` support and accessible vector iconography

---

## License

Distributed under the MIT License.
