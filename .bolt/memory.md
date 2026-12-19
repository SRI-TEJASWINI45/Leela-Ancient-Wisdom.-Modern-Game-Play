# Project memory

## Product intent & audience

- App is a study/learning tool built around "content cards" that convert source text into quiz/game items.
- Iterative R-numbered build phases: R1 = game hub (`src/engine/cardToGames.ts`, `src/screens/R1Hub.tsx`) — frozen per user instruction, do not refactor. R2 = fact-checked content generation from source text (current phase).
- R2 goal: generate quiz items grounded in a source text, with verification/auditing (rejection metrics, CSV export, 2-reviewer accuracy targeting ≥ 90%).

## Brand personality & voice

- Tone of existing screens: friendly, utilitarian study-app UI with clear status indicators ("Offline mode" / "Gemini live" badges).
- Voice in UI copy is plain and task-focused (e.g., "Run 50-Item Check").

## Visual design & UX direction

- Existing app patterns: React screens under `src/screens/`, navigation via a NavBar, entry points embedded as cards (R2 Lab is discoverable from the Profile screen rather than the main nav).
- New screens should match the established visual style of existing screens rather than introduce a new design system.
- Lab/dashboard-style layout used for R2: source-text input, single prominent run button, live rejection-rate meter with accepted/rejected counts, one sample rejected item with reason, one-tap CSV export, reviewer accuracy input with a ≥ 90% target flag.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind classes, lucide-react icons, `@/` path alias (per `.bolt/prompt`; no extra UI/icon packages).
- Routes are lazy-loaded in `App.tsx`, following the R1Hub pattern; R2 Lab lives at `/r2-lab`. NavBar and existing routes left untouched.
- Engine: `src/engine/r2FactChecker.ts` with three exports:
  - `generateItemsFromSource(sourceText, cardId, count = 50)` — uses `VITE_MITRA_AI_MODEL`/Gemini env config when keys are present; instant deterministic offline/mock fallback requiring zero API keys. Items: `{ id, question, options, answer, citation, difficulty }`.
  - `verifyAgainstSource(item, sourceText)` — token-overlap grounding score (~80% threshold) plus duplicate and option-mismatch checks; returns `{ accepted, reason, score }`.
  - `runBatchAudit(sourceText, count = 50)` — returns `{ total, accepted, rejected, rejectionRate, items, logCsv }`.
- R1 files and existing routes are explicitly off-limits; a pre-existing typecheck error in `cardToGames.ts` was deliberately left unfixed.

## Open questions & assumptions

- Assumed the demo content card's text is a suitable default prefill for the R2 Lab source input.
- Reviewer accuracy input is currently a placeholder/manual entry; no persistence or real reviewer workflow yet.
- Gemini generation behavior under real API keys is untested in-session; only the offline fallback path was exercised.
- Token-overlap grounding (80% threshold) is a heuristic — may need tightening if false accepts appear with real source texts.