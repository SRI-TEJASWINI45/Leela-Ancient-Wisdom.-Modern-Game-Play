# Project memory

## Product intent & audience

- Study/learning tool built around "content cards" that convert source text into quiz/game items.
- Iterative R-numbered build phases: R1 = game hub (`src/engine/cardToGames.ts`, `src/screens/R1Hub.tsx`) — frozen, do not refactor. R2 = fact-checked content generation (R2 Lab). R3 = assessments (pre/post tests) with an admin analytics screen; all existing phases and routes are frozen — minimal fixes only.

## Brand personality & voice

- Friendly, utilitarian study-app UI with clear status indicators ("Offline mode" / "Gemini live" badges).
- Plain, task-focused UI copy (e.g., "Run 50-Item Check").

## Visual design & UX direction

- React screens under `src/screens/`, NavBar navigation; entry points embedded as cards (R2 Lab discoverable from Profile screen, not main nav).
- New screens/components match the established visual style; no new design system.
- R2 Lab pattern: source-text input, single prominent run button, live rejection-rate meter, sample rejected item with reason, one-tap CSV export, reviewer accuracy input with ≥ 90% flag.
- Adaptive UI pattern (Quiz Race): compact badge under the timer showing Elo, streaks, and "Next: Harder/Easier/Steady"; note on difficulty step; "Simulate 3 Right / 3 Wrong" demo buttons.
- R3 Pre/Post & Gain tab: cohort averages panel (avg pre/post/gain/gain %); "Synthetic / Demo data — no PII" labeling kept in header, footer, and JSON export; small "Demo" tag per learner row.
- R3 learner rows are expandable: collapsed row shows pre → post, colored gain (green/red), gain %; expanded breakdown shows pre-score/10, post-score/10, gain, gain %, "Mastered" topics (post ≥ 8/10), "Missed" topics (< 6/10), and a 1-line next-step insight.
- 360px zero-overflow constraint: truncating names, wrapping chips, no horizontal overflow.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind classes, lucide-react icons, `@/` path alias (per `.bolt/prompt`; no extra UI/icon packages).
- Routes lazy-loaded in `App.tsx`; R1, R2 Lab, Elo, and existing routes are frozen — no refactors, minimal fixes only.
- R1 files off-limits to refactor except minimal bugfixes; `tsc --noEmit` + production build pass with zero errors (last verified after R3 edits).
- R2 engine: `src/engine/r2FactChecker.ts` (`generateItemsFromSource`, `verifyAgainstSource` with ~80% token-overlap grounding, `runBatchAudit` with `logCsv`).
- Elo engine (`src/engine/eloEngine.ts`): per-user `eloRating` (default 1200), streak-based difficulty steps (3-right → up, 3-wrong → down). Persisted in `r1_elo` DB table (own-row access) mirrored to localStorage; wired into Quiz Race only. Live DB lacks `r1_progress` table; localStorage mirror used; user declined table creation for now.
- R3 engine: `src/engine/r3Assessments.ts` — 10-question pre/post tests generated deterministically per card; per-learner metrics pre, post, gain, gainPercent computed in engine and included in exports; strengths/missed-topic computation added (post ≥ 8/10 = mastered, < 6/10 = missed) with a per-learner next-step insight string.
- R3 demo cohort: 12 synthetic learners with realistic varied names (e.g., Ananya Rao, Rohan Verma, Meera Nair) instead of generic labels; exceeds the ≥ 10-user threshold for cohort averages. CSV export keeps raw pre/post/gain/gain % per learner; JSON export embeds cohort averages and the synthetic-data notice. Old saved demo data persists under old labels — reseeding adds the named cohort alongside it.
- User prefers minimal edits to existing frozen files even when adding features (expandable rows, richer metrics).

## Open questions & assumptions

- R3 expandable breakdowns and named demo cohort verified by build/type checks only, not exercised in the running app.
- Expanded-row thresholds (8/10 mastered, 6/10 missed) are arbitrary; may need tuning.
- Assumed the demo content card's text is a suitable default prefill for the R2 Lab source input.
- Reviewer accuracy input is manual entry; no persistence or real reviewer workflow yet.
- Gemini generation under real API keys untested in-session; only offline fallback exercised.
- Token-overlap grounding (80%) is a heuristic — may need tightening if false accepts appear.
- Elo difficulty thresholds (3-streak, step sizes) not playtested; may need tuning.
- Optional follow-up offered but not approved: creating a live DB table for R1 progress sync.