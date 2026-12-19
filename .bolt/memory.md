# Project memory

## Product intent & audience

- Study/learning tool built around "content cards" that convert source text into quiz/game items.
- Iterative R-numbered build phases: R1 = game hub (`src/engine/cardToGames.ts`, `src/screens/R1Hub.tsx`) — frozen, do not refactor. R2 = fact-checked content generation from source text (verification/auditing, CSV export, ≥ 90% reviewer accuracy target). R3-phase work includes an adaptive Elo/difficulty system layered onto R1 games.

## Brand personality & voice

- Friendly, utilitarian study-app UI with clear status indicators ("Offline mode" / "Gemini live" badges).
- Plain, task-focused UI copy (e.g., "Run 50-Item Check", "Simulate 3 Right").

## Visual design & UX direction

- React screens under `src/screens/`, NavBar navigation; entry points embedded as cards (R2 Lab discoverable from Profile screen, not main nav).
- New screens/components must match the established visual style; no new design system.
- R2 Lab pattern: source-text input, single prominent run button, live rejection-rate meter with accepted/rejected counts, sample rejected item with reason, one-tap CSV export, reviewer accuracy input with ≥ 90% flag.
- In-game adaptive UI pattern (Quiz Race): compact badge under the timer showing Elo, right/wrong streaks, and "Next: Harder/Easier/Steady"; a note appears on difficulty step and remaining questions reshuffle; small "Simulate 3 Right / 3 Wrong" demo buttons for walkthroughs.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind classes, lucide-react icons, `@/` path alias (per `.bolt/prompt`; no extra UI/icon packages).
- Routes lazy-loaded in `App.tsx` (R1Hub pattern); R2 Lab at `/r2-lab`. NavBar and existing routes untouched. R1 files off-limits to refactor except minimal bugfixes.
- Pre-existing typecheck error in `cardToGames.ts` fixed (optional fields passed where strings required; filled with fallbacks matching card-loader normalization, no behavior change). `tsc --noEmit` and production build now pass with zero errors.
- R2 engine: `src/engine/r2FactChecker.ts` with `generateItemsFromSource(sourceText, cardId, count = 50)` (Gemini env config when keys present; deterministic offline fallback needing zero keys; items `{ id, question, options, answer, citation, difficulty }`), `verifyAgainstSource(item, sourceText)` (token-overlap grounding ~80% threshold + duplicate/option-mismatch checks → `{ accepted, reason, score }`), and `runBatchAudit(sourceText, count = 50)` → `{ total, accepted, rejected, rejectionRate, items, logCsv }`.
- Elo engine (`src/engine/eloEngine.ts`): per-user `eloRating` (default 1200), `rightStreak`, `wrongStreak`. After 3 consecutive wrong → lower Elo and step difficulty down; after 3 consecutive right → raise Elo and step difficulty up; opposite streak resets on every answer.
- Elo persistence: signed-in users stored in a new `r1_elo` database table (own-row access only); mirrored to localStorage so demos work offline — matching existing R1 progress storage pattern (live DB has no `r1_progress` table; R1 progress runs on its localStorage mirror; missing-table console warning is benign, user declined table creation for now).
- Elo wired into Quiz Race only; Match the Pairs and Timeline Ordering untouched since they aren't right/wrong question flows.

## Open questions & assumptions

- Badge and demo buttons verified by build/type checks only, not by playing a round in the running app.
- Assumed the demo content card's text is a suitable default prefill for the R2 Lab source input.
- Reviewer accuracy input is placeholder/manual entry; no persistence or real reviewer workflow yet.
- Gemini generation under real API keys untested in-session; only offline fallback exercised.
- Token-overlap grounding (80% threshold) is a heuristic — may need tightening if false accepts appear.
- Elo difficulty steps have not been playtested; thresholds (3-streak, step sizes) may need tuning after real use.
- Optional follow-up offered but not approved: creating a live DB table for R1 progress sync.