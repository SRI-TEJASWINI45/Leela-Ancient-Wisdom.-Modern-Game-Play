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
- R3 Pre/Post & Gain tab pattern: per-learner rows showing pre → post, gain (green positive / red negative), and gain %; cohort averages panel (avg pre/post/gain/gain %); "Demo/Synthetic data — no PII" labeling in header, footer, and JSON export.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind classes, lucide-react icons, `@/` path alias (per `.bolt/prompt`; no extra UI/icon packages).
- Routes lazy-loaded in `App.tsx`; R1, R2 Lab, Elo, and existing routes are frozen — no refactors, minimal fixes only.
- R1 files off-limits to refactor except minimal bugfixes; a pre-existing typecheck error in `cardToGames.ts` was fixed and `tsc --noEmit` + production build pass with zero errors.
- R2 engine: `src/engine/r2FactChecker.ts` (`generateItemsFromSource`, `verifyAgainstSource` with ~80% token-overlap grounding, `runBatchAudit` with `logCsv`).
- Elo engine (`src/engine/eloEngine.ts`): per-user `eloRating` (default 1200), streak-based difficulty steps (3-right → up, 3-wrong → down). Persisted in `r1_elo` DB table (own-row access) mirrored to localStorage; wired into Quiz Race only. Live DB lacks `r1_progress` table; localStorage mirror used; user declined table creation for now.
- R3 engine: `src/engine/r3Assessments.ts` — 10-question pre/post tests generated deterministically per card; per-learner metrics include pre, post, gain, gainPercent (engine-computed and included in exports; gain % was missing from on-screen rows and was added as a column). UI: `src/screens/R3AdminScreen.tsx` Pre/Post & Gain tab.
- R3 demo cohort: 12 synthetic learners ("Demo Learner NN", no PII), exceeds the ≥ 10-user threshold for showing cohort averages. CSV export includes raw pre/post/gain/gain % per learner; JSON export embeds cohort averages and the synthetic-data notice.

## Open questions & assumptions

- R3 screen verified by build/type checks only, not exercised in the running app.
- Assumed the demo content card's text is a suitable default prefill for the R2 Lab source input.
- Reviewer accuracy input is manual entry; no persistence or real reviewer workflow yet.
- Gemini generation under real API keys untested in-session; only offline fallback exercised.
- Token-overlap grounding (80%) is a heuristic — may need tightening if false accepts appear.
- Elo difficulty thresholds (3-streak, step sizes) not playtested; may need tuning.
- Optional follow-up offered but not approved: creating a live DB table for R1 progress sync.