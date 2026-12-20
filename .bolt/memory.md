# Project memory

## Product intent & audience

- Study/learning tool built around "content cards" that convert source text into quiz/game items.
- R1 game hub (`src/engine/cardToGames.ts`, `src/screens/R1Hub.tsx`) offers three games (Quiz Race timed, Match-the-Pairs, Timeline Ordering), all generated from one card's topic + facts with zero per-card code changes.
- Iterative R-numbered phases: R2 = fact-checked content generation (R2 Lab). R3 = assessments (pre/post) with admin analytics. R4 = content admin + audit trail. All frozen phases/routes: minimal fixes only.
- Explicit R1 requirement: points, streaks, and levels persist per user and appear on Profile; lightweight assets/logic for fast mobile load (< 3s target).
- Latest addition (user-requested): minimal "Source to 3 Games" preview/generator — paste source text + facts, check citations/grounding, and preview all three games from a single card. Frozen files (`R1Hub.tsx`, `cardToGames.ts`, `r2FactChecker.ts`, `R3AdminScreen.tsx`, existing routes) explicitly must not be refactored.

## Brand personality & voice

- Friendly, utilitarian study-app UI with clear status indicators ("Offline mode" / "Gemini live" badges).
- Plain, task-focused UI copy (e.g., "Run 50-Item Check").

## Visual design & UX direction

- React screens under `src/screens/`, NavBar navigation; entry points embedded as cards (R2 Lab and Source Preview discoverable from Profile screen, not main nav).
- New screens/components match established visual style; no new design system.
- R2 Lab pattern: source-text input, single prominent run button, live rejection-rate meter, sample rejected item with reason, one-tap CSV export, reviewer accuracy input with ≥ 90% flag.
- Source Preview pattern: source text input, facts entered one per line as "claim | citation"; grounding panel with per-fact green/red token-overlap percentages and citation verification; below it, three preview launchers — playable timed Quiz Race (20s/question, answers revealed with citations), Match-the-Pairs grid, Timeline in year order (fact-order fallback noted for undated facts).
- Adaptive UI pattern (Quiz Race): compact badge under the timer showing Elo, streaks, "Next: Harder/Easier/Steady".
- R3 Pre/Post & Gain tab: cohort averages panel; "Synthetic / Demo data — no PII" labeling in header, footer, and JSON export; "Demo" tag per learner row; expandable rows (pre → post, colored gain, breakdown, Mastered/Missed topics, next-step insight).
- Audit Log tab: content_admin-only; learners/teachers see a 403 "Forbidden" panel. Rows show user, role, action, target, timestamp.
- 360px zero-overflow constraint: truncating names, wrapping chips, no horizontal overflow.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind classes, lucide-react icons, `@/` path alias (per `.bolt/prompt`; no extra UI/icon packages).
- Routes lazy-loaded in `App.tsx`; R1, R2 Lab, Elo, R3, and existing routes frozen — no refactors, minimal fixes only. `tsc --noEmit` + production build pass with zero errors (last verified after Source Preview addition).
- Frozen-list constraint honored for Source Preview: only new files plus one lazy route in `App.tsx` and an entry card in `ProfileScreen.tsx`; R1Hub, cardToGames, r2FactChecker, R3AdminScreen untouched.
- Source Preview implementation: `src/engine/sourcePreview.ts` (parsing, grounding checks, preview builder reusing existing game builders rather than duplicating them) + `src/screens/SourcePreview.tsx`.
- R1 game audit (user-requested) found two gaps, fixed minimally:
  - `R1Hub.tsx` syncs max of (existing profile value, game value) points/streak/level into the user profile after each round.
  - `cardToGames.ts` Timeline Ordering falls back to fact-list order when a card's facts have no years.
- Per-game code is bundled in small files loaded only when played (supports < 3s mobile load target).
- R2 engine: `src/engine/r2FactChecker.ts` (`generateItemsFromSource`, `verifyAgainstSource` with ~80% token-overlap grounding, `runBatchAudit` with `logCsv`).
- Elo engine (`src/engine/eloEngine.ts`): per-user `eloRating` (default 1200), streak-based difficulty steps; persisted in `r1_elo` DB table mirrored to localStorage; wired into Quiz Race only. Live DB lacks `r1_progress` table; localStorage mirror used; user declined table creation.
- R3 engine: `src/engine/r3Assessments.ts` — 10-question deterministic pre/post tests per card; per-learner pre/post/gain/gainPercent; strengths/missed-topic computation with next-step insight.
- R3 demo cohort: 12 synthetic named learners (e.g., Ananya Rao, Rohan Verma, Meera Nair); CSV keeps raw metrics, JSON embeds cohort averages + synthetic-data notice; reseeding adds named cohort alongside old demo data.
- R4 audit trail: centralized in `src/security/auditLog.ts` (public signature preserved, no frozen files touched). Entry: `{ user, role, action, target, timestamp }`. Events: login/role switch, card upload, approve/reject, CSV/JSON score exports. Saved to DB with localStorage mirror backup; access enforced at DB level, not just UI gating.
- User prefers minimal edits to existing frozen files even when adding features.

## Open questions & assumptions

- Source Preview verified by build/type checks only, not exercised in the running app; grounding checks duplicate the ~80% token-overlap heuristic rather than calling `r2FactChecker` directly (to avoid touching frozen files) — drift risk if the R2 heuristic changes.
- Facts "claim | citation" line format is an assumption; may need clearer input affordance or validation errors.
- R1 profile-sync and timeline-fallback fixes verified by build/type checks only.
- Max-merge sync (profile vs game value) is an assumption; may need adjustment if stats should reset or decay.
- Fact-order fallback for undated timelines is a heuristic; ordering may feel arbitrary without years.
- R3 expandable breakdowns, named demo cohort, and R4 audit trail verified by build/type checks only.
- Expanded-row thresholds (8/10 mastered, 6/10 missed) arbitrary; may need tuning.
- Assumed the demo content card's text is a suitable default prefill for the R2 Lab source input.
- Reviewer accuracy input is manual entry; no persistence or real reviewer workflow yet.
- Gemini generation under real API keys untested in-session; only offline fallback exercised.
- Token-overlap grounding (80%) is a heuristic — may need tightening if false accepts appear.
- Elo difficulty thresholds (3-streak, step sizes) not playtested.
- Audit log retention/viewing volume (pagination, filtering) not yet specified.
- Optional follow-up offered but not approved: creating a live DB table for R1 progress sync.