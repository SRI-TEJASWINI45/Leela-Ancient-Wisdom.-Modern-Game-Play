# Evidence — Leela (HWA26-5K4U · Varahi Heritage)

- **Team:** Varahi Heritage (`HWA26-5K4U`), Hall 2.1, Seat 25
- **Live App (Bolt):** https://gamified-cultural-he-ni2h.bolt.host
- **Repository:** https://github.com/SRI-TEJASWINI45/Leela-Ancient-Wisdom.-Modern-Game-Play
- **Latest Verified README Commit:** `e173395` (tag target: `phase2-final`)
- **Bolt Reference Build:** Version 68 (Dec 20, 2026)
- **Dashboard Status Note:** At export time, HackWithAditya showed `0 of 5 required files uploaded` and `Submissions are closed` (local/offline bundle prepared).

## Verification Commands & Reported Results
- `npm run typecheck` — 0 errors (reported in Bolt V61/V63/V68)
- `npm test` (Vitest) — 37/37 passing across 5 test files (reported in Bolt V63; re-run locally after final merge)
- `npm run build` — production bundle succeeds; R-routes lazily loaded
- `npm run test:coverage` — **5.21% statements overall** (logic modules tested in Node without DOM rendering, e.g., `cardToGames.ts`, `i18n.ts`; UI screens not covered by Node unit tests)
- `npm run perf:check` — real build/chunk timing check (attach latest terminal log output here)

## Requirements & NFR Proof Summary
- **R1 (Micro-game engine):** Quiz race, match-the-pairs, timeline ordering from content cards; user profile stats; 360px mobile layout verified by user.
- **R2 (Fact-checked generation & Elo):** Source grounding check, 50-item evaluation fixture/CSV & 2-rater summary, Elo rating bands & streak policy documented in `docs/mc3/r5_test_evidence.md`.
- **R3 (Learning gains & admin):** 10-question pre/post gain math, teacher approval gate, class weak-topic averages, 12-learner synthetic fixture (no PII).
- **R4 (RBAC & audit trail):** `learner`, `teacher`, `content_admin` roles; `403` role guards; sliding-window `429` rate limit; secret redaction; append-only audit log with offline demo fallback.
- **R5 (EN/TE/HI & accessibility):** Language switching, Web Speech TTS (`te-IN` / `hi-IN` with fallback), replayable <=5-step onboarding, 360px layout guard tests.
- **NFR (Setup, tests, timing):** `npm run start:demo` and `docker compose up` in `README.md`; architecture reference in `ARCHITECTURE.md`. Pending live-browser timing/E2E capture to paste below.

## Attached Proof Checklist
- [ ] Paste raw terminal output of `npm run typecheck`, `npm test`, `npm run test:coverage`, and `npm run perf:check`
- [ ] List screenshot filenames inside `screenshots.zip` (auth/roles, 403/429, TE/HI TTS, 360px, audit log)
- [ ] Confirm `HWA26-5K4U_demo.mp4` duration (<= 5 min) and `phase2-final` tag push
