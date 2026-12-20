# Project memory

## Product intent & audience

- Study tool converting "content cards" into quiz/game items. R1 game hub (`src/engine/cardToGames.ts`, `src/screens/R1Hub.tsx`): Quiz Race (timed), Match-the-Pairs, Timeline Ordering — all generated from one card with zero per-card code.
- Phases: R2 = fact-checked content generation (R2 Lab); R3 = pre/post assessments with admin analytics; R4 = content admin + audit trail + role-based login with manual audit log entry. All frozen phases/routes: minimal fixes only.
- R1 requirement: points/streaks/levels persist per user, shown on Profile; fast mobile load (<3s target).
- User-requested "Source to 3 Games" preview/generator (paste source + facts, grounding check, preview all three games).

## Brand personality & voice

- Friendly, utilitarian study-app UI with clear status indicators ("Offline mode" / "Gemini live" badges).
- Plain, task-focused copy (e.g., "Run 50-Item Check").

## Visual design & UX direction

- Screens under `src/screens/`, NavBar navigation; R2 Lab and Source Preview entry cards live on Profile screen, not main nav.
- New screens match established style; no new design system.
- R2 Lab: source input, single run button, live rejection-rate meter, sample rejected item, CSV export, ≥90% reviewer-accuracy flag.
- Source Preview: facts as "claim | citation" lines; grounding panel with per-fact token-overlap percentages; three playable preview launchers below.
- Quiz Race: Elo/streak badge under timer with "Next: Harder/Easier/Steady".
- R3 Pre/Post & Gain tab: cohort averages, expandable learner rows (pre → post, colored gain, Mastered/Missed topics, insight), "Synthetic / Demo data — no PII" labeling throughout.
- Audit Log tab: content_admin-only; learners/teachers get 403 "Forbidden" panel.
- 360px zero-overflow constraint: truncation, wrapping chips, no horizontal overflow.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react, `@/` alias (per `.bolt/prompt`; no extra UI/icon packages). Lazy routes in `App.tsx`.
- Frozen files (R1Hub, cardToGames, r2FactChecker, R3AdminScreen, existing routes): minimal fixes only. Verified via `tsc --noEmit` + clean production build after each addition.
- Engines: `r2FactChecker.ts` (~80% token-overlap grounding, batch audit + CSV); `eloEngine.ts` (default 1200, streak-based difficulty, Quiz Race only, persisted in `r1_elo` DB + localStorage mirror; `r1_progress` table declined by user); `r3Assessments.ts` (10-question deterministic pre/post tests per card).
- R3 demo: 12 synthetic named learners; CSV raw metrics, JSON embeds averages + synthetic-data notice.
- R4 audit trail centralized in `src/security/auditLog.ts` (public signature preserved); entries `{ user, role, action, target, timestamp }`; DB-level access enforcement, not just UI gating.
- Login role selector accepts only learner/teacher/content_admin; manual audit log entry restricted; per-action rate limiting (e.g., 5/min sign-up) returns 429 without throwing; sensitive fields (password/token/API key) redacted from payloads and masked in logs.
- Test suite: `vitest` — 21 tests passing, incl. 13 in `src/test/r4AuthAudit.test.ts` (role validation, 403 guards, 429 handling, redaction, session role round-trip). Browser deps stubbed (no DOM packages installed); Supabase env placeholders in `vite.config.ts` for test runner only.
- Docs updated: README "Security: Role-Based Login & Audit Trail" section; `docs/mc2/r4_auth_notes.md` covers role-based login + manual audit entry flow.
- R1 fixes (max-merge profile sync of points/streak/level; timeline fact-order fallback for undated facts) done minimally.
- User strongly prefers not touching existing UI/game logic; new features go in new files + one lazy route/entry card.

## Open questions & assumptions

- R4 tests are the first real test coverage; broader screens/games still verified by build/type checks only.
- Source Preview grounding duplicates the ~80% token-overlap heuristic rather than calling `r2FactChecker` (frozen-file avoidance) — drift risk if heuristic changes.
- "claim | citation" input format is an assumption; may need validation affordances.
- Max-merge profile sync assumption (no reset/decay semantics defined).
- Fact-order timeline fallback is heuristic; may feel arbitrary without years.
- R3 expanded-row thresholds (8/10 mastered, 6/10 missed) arbitrary; reviewer accuracy is manual, unpersisted.
- Gemini under real API keys untested in-session; only offline fallback exercised.
- Elo thresholds not playtested; audit log retention/pagination/filtering unspecified.
- Optional live DB table for R1 progress sync offered but not approved.