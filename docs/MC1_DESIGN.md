# Leela (HWA26-5K4U) — MC-1 Design & Task Plan

## Phase-2 Goal
Turn Leela into an auditable, adaptive learning game with source-grounded fact checking, Elo-style difficulty, pre/post-test learning gains, RBAC + audit logs, and EN/TE/HI support.

## Architecture
- Frontend: React/Bolt app (360px mobile-first, i18next, Web Speech API)
- Backend: API for auth/RBAC, content generation + fact checker, Elo rating, pre/post tests, audit logs
- Storage: DB tables for users, content_cards, game_items, assessments, audit_logs (+ offline mock JSON fallback)

## 4-Member Task Split
- CHAVAKULA SRI TEJASWINI (Lead): R2 (generation, fact checker, Elo) + NFR coordination
- Pothula Venkata Madhuri: R1 (quiz race, match-the-pairs, timeline ordering, profile)
- Shaik Shama: R3 & R4 (pre/post tests, approval flow, auth/RBAC, rate limit, audit logs)
- Papana Lahari Devi: R5 (EN/TE/HI i18n, TTS, 360px UX, onboarding) + QA
