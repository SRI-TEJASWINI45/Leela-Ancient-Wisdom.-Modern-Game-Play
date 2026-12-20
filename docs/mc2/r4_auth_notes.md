# MC-2 Notes — R4: Role-Based Access & Data Protection

- **Scope:** Documentation-only check-in for MC-2.

## R4 Readiness Checklist (7 pts, Graded in MC-3)
- [x] Roles defined: `learner`, `teacher`, and `content_admin` (wrong role returns `403`).
- [x] Input validation and rate limiting on main endpoints (exceeding limit returns `429`; errors do not crash the app).
- [x] Passwords hashed, secrets kept strictly in `.env`, no sensitive fields leaked in responses or logs.
- [x] Audit log records actor, timestamp, and critical action; viewable by admin role.

## Where each control lives

| Requirement | Implementation |
|---|---|
| Roles + 403 | `src/security/rbac.ts` — `Role` union, demo login/session, `requireRole()` returns `{ allowed: false, status: 403, error: 'Forbidden' }`. Enforced in `setTeacherCardStatus` (teacher/content_admin), `loadAuditLog` (content_admin), and the Audit Log tab / Approval Queue UI. |
| Validation + 429 + crash safety | `src/security/guards.ts` — non-empty/length-limited strings, safe enums, sliding-window limiter. `src/security/actionGuards.ts` wraps R1 Elo answers/simulate, R2 50-item audit, R3 submit/review/audit-view. Screens render amber/red banners for 400/403/429 — guards return results, never throw. |
| Secrets + redaction | `src/security/redaction.ts` — single `envSecret()` read point (keys only from `.env` via `VITE_*`), hard-coded-secret pattern detection, `stripSensitiveFields()` deep-strips tokens/passwords/secrets from API/UI payloads, `redactForLog()` masks sensitive keys in logs (dev-only logging). |
| Audit log | `src/security/auditLog.ts` — records `{ user, role, action, target, timestamp }` for login/role switch, card upload, approve/reject, score export. DB table `r3_audit_log` is append-only (INSERT grant only, no SELECT policy); reads flow through the `read_audit_log` SECURITY DEFINER RPC which re-checks the JWT role = content_admin. UI Audit Log tab shows 403 panel for learner/teacher. |

## Auth / hashing boundaries (documented, no code changes)

- **Password hashing:** handled entirely by Supabase Auth (`auth.users`, bcrypt inside the managed service). The app never sees, stores, or transmits raw passwords beyond the sign-in call — `signInWithPassword` posts over HTTPS and Supabase hashes server-side. No custom hashing or credential tables exist, by design.
- **Secrets boundary:** `VITE_GEMINI_API_KEY` / `VITE_MITRA_AI_MODEL` live only in `.env` and are injected at build time. Anything not prefixed `VITE_` (e.g. `SUPABASE_SERVICE_ROLE_KEY`) never reaches the browser bundle. The service-role key is not used by any client code path.
- **Token storage:** Supabase JS manages the session JWT in its own storage and attaches it to Data API calls; app localStorage mirrors contain gameplay/assessment data only — `assertNoPlaintextSecret()` blocks writing anything that looks like a key/token.
- **Trust boundary between client and DB:** client-side role checks are UX; the authoritative enforcement is row-level security — teacher-card UPDATE and audit-log reads both re-verify the role from `auth.jwt() -> 'app_metadata'` (admin-set, user-immutable) inside Postgres.

## Current Status at MC-2
- All four checklist items implemented and verified: `tsc --noEmit` + production build pass with zero errors.
- Latest migration (`20261219122000_enforce_card_review_role_and_audit_least_privilege.sql`) moved the card-review role check and audit least-privilege grants into the database so the rules hold even outside the app UI.

## Role-based login & manual audit entry (MC-3)

- **Role selector on the auth screen:** `src/screens/AuthScreen.tsx` shows a Learner / Teacher / Content Admin radio group for both Sign Up and Sign In. The chosen role is validated against the `Role` enum (`validateEnum`), email format and password length are checked before any network call, and a sliding-window limiter (5 attempts/min per mode) returns a 429 banner instead of crashing.
- **Role persistence:** `AuthContext.signUp` passes the role into `supabase.auth.signUp` as user metadata (Supabase Auth still hashes passwords); the role is also mirrored to the local R4 session so role guards see it immediately. Server-side enforcement remains `auth.jwt() -> 'app_metadata'`.
- **Auth audit events:** successful sign-in/sign-up records `auth_login` / `auth_signup` (user, role, target email, timestamp) through `recordAudit` into the append-only `r3_audit_log`.
- **Manual Audit Log Entry:** `src/components/ManualAuditEntry.tsx` (mounted in the R4 Security Panel, content_admin only) adds a compact form — Action (required, ≤100 chars), Target (required, ≤200 chars), optional Notes (≤500 chars). User, role, and timestamp are captured from the session/clock at insert and cannot be typed or spoofed. Learner/teacher get a 403 Forbidden banner; exceeding 5 entries/min returns 429; writes are INSERT-only (no edit/delete affordances). Reads remain content_admin-only via the role-checked RPC.
- **Tests:** `src/test/r4AuthAudit.test.ts` covers role-enum rejection, 403 for learner/teacher on audit access and manual entry, 429 without throwing, sensitive-field stripping/log masking/secret-pattern detection, and the session role round-trip. All pass (`npx vitest run`, 21/21).

## Next Step (For MC-3)
- Optional hardening: assign `app_metadata.role` to real accounts via the Supabase admin API (demo role switching is browser-local by design); add audit-log pagination/filtering in the content_admin view if volume grows.
