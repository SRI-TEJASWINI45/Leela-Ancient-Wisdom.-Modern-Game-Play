/*
# Enforce privileged card reviews and least-privilege audit grants

1. Modified policies
- `r3_teacher_cards` UPDATE policy now requires the caller's JWT app_metadata role to be 'teacher' or 'content_admin' (app_metadata is admin-set and user-immutable). Previously any authenticated user could change card status (approve/reject) via the Data API, bypassing the app-level role guard. INSERT (submit) and SELECT (view) stay open to authenticated users — submissions start pending_approval and are never playable until a privileged review approves them.
- `r3_audit_log` grants tightened to least privilege: anon loses all access; authenticated keeps INSERT only (append-only trail). SELECT was already unreachable (no SELECT policy; reads flow through the content_admin-checked read_audit_log RPC); UPDATE/DELETE are now revoked so the trail cannot be altered even in principle.
2. Security changes
- DROP + recreate the teacher-card UPDATE policy with the role predicate.
- REVOKE UPDATE, DELETE, SELECT on r3_audit_log FROM anon, authenticated; REVOKE ALL FROM anon.
3. Notes
- Demo sessions (role stored only in the browser) run under a JWT without the app_metadata role, so their status changes persist to the local mirror while the database rejects the remote write — the app already treats remote writes as best-effort. Real deployments assign the role in app_metadata via the Supabase admin API.
- Idempotent: policies drop-then-recreate; grants re-issued.
*/

DROP POLICY IF EXISTS "Anyone signed in can update teacher cards" ON r3_teacher_cards;
CREATE POLICY "Only teacher or content_admin can review cards"
ON r3_teacher_cards FOR UPDATE
TO authenticated
USING (COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', 'learner') IN ('teacher', 'content_admin'))
WITH CHECK (COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', 'learner') IN ('teacher', 'content_admin'));

REVOKE ALL ON r3_audit_log FROM anon;
REVOKE UPDATE, DELETE, SELECT ON r3_audit_log FROM authenticated;
GRANT INSERT ON r3_audit_log TO authenticated;
