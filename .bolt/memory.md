# Project memory

## Product intent & audience

- Study/learning tool built around "content cards" that convert source text into quiz/game items.
- Iterative R-numbered build phases: R1 = game hub (`src/engine/cardToGames.ts`, `src/screens/R1Hub.tsx`) — frozen, do not refactor. R2 = fact-checked content generation (R2 Lab). R3 = assessments (pre/post tests) with an admin analytics screen. R4 = content admin + audit trail. All existing phases and routes are frozen — minimal fixes only.

## Brand personality & voice

- Friendly, utilitarian study-app UI with clear status indicators ("Offline mode" / "Gemini live" badges).
- Plain, task-focused UI copy (e.g., "Run 50-Item Check").

## Visual design & UX direction

- React screens under `src/screens/`, NavBar navigation; entry points embedded as cards (R2 Lab discoverable from Profile screen, not main nav).
- New screens/components match the established visual style; no new design system.
- R2 Lab pattern: source-text input, single prominent run button, live rejection-rate meter, sample rejected item with reason, one-tap CSV export, reviewer accuracy input with ≥ 90% flag.
- Adaptive UI pattern (Quiz Race): compact badge under the timer showing Elo, streaks, and "Next: Harder/Easier/Steady".
- R3 Pre/Post & Gain tab: cohort averages panel; "Synthetic / Demo data — no PII" labeling kept in header, footer, and JSON export; small "Demo" tag per learner row. Learner rows expandable: collapsed shows pre → post, colored gain, gain %; expanded shows breakdown, "Mastered" topics (post ≥ 8/10), "Missed" topics (< 6/10), 1-line next-step insight.
- Audit Log tab: content_admin-only; learners/teachers see a 403 "Forbidden" panel. Rows show user, role, action, target, timestamp.
- 360px zero-overflow constraint: truncating names, wrapping chips, no horizontal overflow.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind classes, lucide-react icons, `@/` path alias (per `.bolt/prompt`; no extra UI/icon packages).
- Routes lazy-loaded in `App.tsx`; R1, R2 Lab, Elo, R3, and existing routes frozen — no refactors, minimal fixes only. `tsc --noEmit` + production build pass with zero errors (last verified after R4 audit work).
- R2 engine: `src/engine/r2FactChecker.ts` (`generateItemsFromSource`, `verifyAgainstSource` with ~80% token-overlap grounding, `runBatchAudit` with `logCsv`).
- Elo engine (`src/engine/eloEngine.ts`): per-user `eloRating` (default 1200), streak-based difficulty steps; persisted in `r1_elo` DB table mirrored to localStorage; wired into Quiz Race only. Live DB lacks `r1_progress` table; localStorage mirror used; user declined table creation.
- R3 engine: `src/engine/r3Assessments.ts` — 10-question deterministic pre/post tests per card; per-learner pre/post/gain/gainPercent in engine and exports; strengths/missed-topic computation with next-step insight string.
- R3 demo cohort: 12 synthetic named learners (e.g., Ananya Rao, Rohan Verma, Meera Nair); CSV keeps raw metrics, JSON embeds cohort averages + synthetic-data notice. Old demo data persists; reseeding adds named cohort alongside.
- R4 audit trail: centralized in `src/security/auditLog.ts`, replacing earlier inline audit helpers in `r3ContentAdmin` (public signature preserved, no frozen files touched). Each entry: `{ user, role, action, target, timestamp }` — role field added. Events covered: login/role switch, card upload, approve/reject, CSV and JSON score exports. Entries saved to DB with localStorage mirror as backup.
- Audit access enforced at DB level (reads rejected for non-admins), not just UI gating.
- User prefers minimal edits to existing frozen files even when adding features.

## Open questions & assumptions

- R3 expandable breakdowns, named demo cohort, and R4 audit trail verified by build/type checks only, not exercised in the running app.
- Expanded-row thresholds (8/10 mastered, 6/10 missed) are arbitrary; may need tuning.
- Assumed the demo content card's text is a suitable default prefill for the R2 Lab source input.
- Reviewer accuracy input is manual entry; no persistence or real reviewer workflow yet.
- Gemini generation under real API keys untested in-session; only offline fallback exercised.
- Token-overlap grounding (80%) is a heuristic — may need tightening if false accepts appear.
- Elo difficulty thresholds (3-streak, step sizes) not playtested; may need tuning.
- Audit log retention/viewing volume (pagination, filtering) not yet specified.
- Optional follow-up offered but not approved: creating a live DB table for R1 progress sync.