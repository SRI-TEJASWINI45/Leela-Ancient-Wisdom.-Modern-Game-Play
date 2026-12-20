# Leela-Ancient-Wisdom.-Modern-Game-Play

[![Open in Bolt](https://bolt.new/static/open-in-bolt.svg)](https://bolt.new/~/sb1-218oaw4p)
# LEELA — Ancient Wisdom. Modern Game Play.

An AI-driven, browser-native 3D gaming platform that transforms scriptural heritage and historical literature into interactive, personalized micro-games.

## 🚀 Setup & Installation Steps

Follow these instructions to run the LEELA ecosystem locally on your system:

### 1. Prerequisites
Ensure you have the following installed on your machine:
*   [Node.js](https://nodejs.org) (v18.0.0 or higher)
*   [npm](https://npmjs.com) (v9.0.0 or higher)

### 2. Clone the Repository
```bash
git clone https://github.com/SRI-TEJASWINI45/Leela-Ancient-Wisdom.-Modern-Game-Play.git
cd Leela-Ancient-Wisdom.-Modern-Game-Play
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Configure Environment Variables
Create a `.env` file in the root directory of your project:
```bash
touch .env
```
Paste the following environment variables into your `.env` file:
```env
# LEELA Core Configuration
VITE_APP_ENV=development
VITE_APP_TITLE=LEELA_Dharmic_Platform

# AI & Search API Endpoint Credentials
VITE_MITRA_AI_MODEL=gemini-1.5-flash
VITE_CONTEXTUAL_SEARCH_API_KEY=your_secure_search_api_key_here
VITE_VOICE_SYNTHESIS_DEFAULT_ACCENT=telugu-in

# Database/Telemetry Sync Configuration (replace YOUR_PROJECT_ID and the key)
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anonymous_key_here
```

### 5. Launch Local Development Server
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173` to explore the live workspace.

### One-Command Setup

Preferred (installs, seeds a placeholder `.env`, starts the dev server):

```bash
git clone https://github.com/SRI-TEJASWINI45/Leela-Ancient-Wisdom.-Modern-Game-Play.git && cd Leela-Ancient-Wisdom.-Modern-Game-Play && npm run start:demo
```

Or with Docker:

```bash
docker compose up
```

Both work without real API keys — the app runs in Offline Demo Mode.

### Verify / Build / Test (one command each)

```bash
npm run typecheck       # TypeScript, zero errors expected
npm test                # vitest suite (R2/R3/R4 evidence, R5 layout guards, user flow)
npm run test:coverage   # vitest with v8 coverage report
npm run build           # production bundle; R-routes are lazily loaded (<3s mobile load)
npm run perf:check      # measures real build/chunk timings, logs them (no fake pass/fail)
```

Measured coverage (statements): **5.21% overall** — logic-heavy engine/security modules are the tested surface (`cardToGames.ts` 94.59%, `i18n.ts` 100%); UI screens are not covered because tests run in a node environment without DOM rendering. See `docs/mc3/r5_test_evidence.md`.

### Architecture at a Glance

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the one-page diagram reference: screens under `src/screens/`, shared engines under `src/engine/` (card-to-games, R2 fact-check, R3 assessments, Elo), security layer under `src/security/` (RBAC, guards, audit log, redaction), and the i18n/TTS layer under `src/lib/` (`i18n.ts`, `speech.ts`).

