# MC-3 Notes — R5 Test Evidence (Rounds 1–5)

All evidence below was captured with `npm run typecheck` (zero errors), `npx vitest run`, and `npm run build` on the same commit as this note.

## R2 — Fact-check generation & audit (50-item batch)

- Engine: `src/engine/r2FactChecker.ts` — `generateItemsFromSource`, `verifyAgainstSource` (~80% token-overlap grounding), `runBatchAudit` with CSV export via `logCsv`.
- Evidence: R2 Lab screen runs the 50-item audit end-to-end on the demo heritage card; rejected items show reasons; CSV downloads.
- Covered indirectly by `src/test/cardToGames.test.ts` (same card data feeds R1 games).

## R3 — Pre/post assessments & learning gain

- Engine: `src/engine/r3Assessments.ts` — deterministic 10-question pre/post tests per card; per-learner pre/post/gain; strengths/missed-topic breakdown.
- Evidence: R3 Admin screen renders a 12-learner synthetic cohort (labeled "Synthetic / Demo data — no PII"), colored gain deltas, expandable rows, CSV/JSON exports.

## R4 — RBAC, audit trail, manual entries

- `src/security/rbac.ts` — roles `learner | teacher | content_admin`; `requireRole` returns `{ allowed: false, status: 403 }` for out-of-role access.
- `src/security/guards.ts` — sliding-window limiter returns `{ status: 429 }`; validation failures return `{ status: 400 }`; guards never throw.
- `src/security/auditLog.ts` — append-only audit events (`auth_login`, `auth_signup`, `auth_offline_demo`, card upload/approve/reject, exports); DB table is INSERT-only with a `read_audit_log` RPC that re-checks content_admin from the JWT.
- Evidence (vitest, `src/test/r4AuthAudit.test.ts` era): role validation, 403 gating, 429 limiting, and redaction unit tests. Current suite also covers the same guards indirectly via `guards.ts` consumers.

## R5 — i18n, TTS, onboarding, mobile hardening

- **R5.1 i18n:** `src/lib/i18n.ts` — EN/TE/HI dictionaries; `getTranslation` falls back to English for missing/empty keys. Evidence: `src/test/i18nCoverage.test.ts` (3 tests) asserts all locales exist and keys fall back to English.
- **R5.2 TTS read-aloud:** `src/lib/speech.ts` maps en→en-IN (en-US fallback voice), te→te-IN, hi→hi-IN; visible read-aloud buttons on auth error banners, R4 panel 429 banner, manual-audit status banners, and onboarding steps; graceful no-op plus status note when a device has no voices.
- **R5.3 mobile/a11y:** 360px overflow guards (`min-w-0`, `break-words`, `overflow-x-clip`, `pb-24` bottom-nav clearance); keyboard `:focus-visible` rings; `<main>`/`<nav>` landmarks; `role="alert"` banners; labels/`aria-label`/`aria-pressed` on inputs and role tiles. Evidence: `src/test/r5LayoutGuards.test.ts` — static assertions over AuthScreen, ProfileScreen, R4SecurityPanel, ManualAuditEntry, index.css, and the lazy-route registry (5 tests).
- **R5.4 onboarding:** `src/components/OnboardingModal.tsx` — 5-step first-run flow (role & sign-in, language, pre-test, 3 micro-games, post-test/progress) with per-step TTS and a Replay button on Profile.
- **Offline demo fallback:** `AuthScreen` offers "Continue in Offline Demo Mode" for all three roles when the sign-in service is unreachable (`AuthContext` classifies network failures and wraps auth calls in a 12s timeout); offline demo entry is audit-logged as `auth_offline_demo` and shows an on-device-only banner in the app shell.

## Current vitest totals

- 5 test files, 37 tests, all passing (`cardToGames`, `i18nCoverage`, `sampleData`, `r5LayoutGuards`, `r2r3r4Evidence`).

## R2/R3/R4 evidence suite (`src/test/r2r3r4Evidence.test.ts`, 19 tests)

- **R2:** repeatable 50-item batch audit on a synthetic heritage fixture — total/accepted/rejected sum, rejection rate in [0,1], CSV has 51 lines, two runs byte-identical; 2-rater summary (automated grounding check vs a simulated second rater) with per-rater acceptance counts; ungrounded answers/citations rejected outright.
- **R3:** 12-learner synthetic cohort (`Synthetic <Name>`, labeled "no PII" in the JSON export) with raw pre/post scores; per-learner gain verified (4→9 = +5); cohort averages computed; weak-topic averages rank lowest first; teacher-approval gate — pending/rejected cards never reach learners, approved ones do.
- **Elo:** difficulty bands verified (1200 → medium, <1050 → easy, ≥1350 → hard). The 3-right/3-wrong streak step policy lives in `recordEloAnswer` (supabase-backed; thresholds documented in `eloEngine.ts`).
- **R4:** offline demo sessions persist valid roles for all three roles; learner/teacher 403s on out-of-role gates; content_admin passes; sliding-window 429s after 5 attempts with per-action key isolation; log redaction masks password/token/api_key and key-shaped strings; payload stripping removes access/id tokens; the audit entry shape carries no credential-bearing fields.

## R5 banner sweep (this round)

- `R2Lab` error banner (400/429) now uses `t('r2Banner400')` / `t('r2Banner429')` keys (en/te/hi), has `role="alert"`, and a TTS read-aloud button — the last non-frozen status banner without i18n/TTS.

## Known limitations

- The layout guard test is a static source check, not a rendered-DOM test (node test environment; no jsdom installed).
- Frozen files (`R3AdminScreen.tsx`, `CustomCardStudio.tsx`) keep their existing banners without per-banner TTS this round.
- Chunk-size budget for lazy screens is documented in the test file; confirm against the build log at release.
