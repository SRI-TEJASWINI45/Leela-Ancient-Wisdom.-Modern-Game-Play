# Leela (HWA26-5K4U) — MC-1 Design & Task Plan

- **Team:** Varahi Heritage (`HWA26-5K4U`) — Hall 2.1, Seat 25
- **Project:** Leela — Ancient Wisdom. Modern Gameplay
- **Milestone:** MC-1 (18 Dec 2026, 10:00 PM) — Understanding, design, and task plan
- **Reference Links:**
  - Dashboard: https://hackathon.adityauniversity.in/dashboard
  - Setup Checklist: https://hackathon.adityauniversity.in/api/auth/team/phase2/checklist.pdf?view=1
  - Phase-2 Requirements: https://hackathon.adityauniversity.in/api/auth/team/phase2/requirements.pdf?view=1
  - Current Web Build: https://gamified-cultural-he-ni2h.bolt.host/

---

## 1. Phase-2 Goal (60-Second Summary)
Turn Leela from a Phase-1 concept into an auditable, adaptive, evidence-backed learning game across **42 points** (`R1–R5` + `NFR`):
- Generate three playable micro-games from a single validated source card with citations.
- Fact-check generated items against the source text, reject unsupported claims, and adapt difficulty with an Elo-style loop.
- Measure learning gains via 10-question pre/post-tests, teacher approval flows, and class weak-topic tracking.
- Enforce role-based access, validation, rate limiting, and audit logs.
- Support English, Telugu, and Hindi with TTS, 360 px mobile layout, replayable onboarding, automated tests, and one-command setup.

---

## 2. Architecture Overview
```text
[360px Mobile / Web UI (Bolt + React + i18next + Web Speech API)]
        |
        v  (HTTPS / JSON, RBAC JWT/Session, 403/429 handling)
[Backend API (Node.js/Express or FastAPI) + Offline Mock Fallback]
        |
        +---> [Content-to-Game Generator (Gemini/Groq)]
        +---> [Fact-Checker (Source Citation & Rejection Log)]
        +---> [Elo Difficulty Engine (3-streak step up/down)]
        +---> [Assessment & Analytics (10-Q Pre/Post + Weak Topics)]
        |
        v
[Database (PostgreSQL/SQLite/Firebase) + audit_logs]
