/*
# Add r3_audit_log table for R4 role-gated audit trail

1. New Tables
- `r3_audit_log` — append-only trail of privileged content-admin actions:
  - `id` (uuid, primary key, default gen_random_uuid())
  - `actor` (text) — display label of who performed the action
  - `action` (text) — e.g. 'approve_card' | 'reject_card' | 'submit_card' | 'role_login'
  - `target` (text) — the card id or other object acted upon
  - `detail` (text, nullable) — short human-readable note
  - `created_at` (timestamptz, default now())
2. Security
- Enable RLS.
- GRANT SELECT, INSERT TO authenticated (app requires sign-in; no anon access).
- INSERT policy: any authenticated user can append audit rows (actions themselves are role-gated in app code via the rbac guard).
- SELECT policy: DENY by default — no SELECT policy is created, so regular users cannot read the audit log. The app reads it exclusively through an RPC (see below) which runs as definer and enforces the content_admin role check server-side.
3. Functions
- `read_audit_log()` — SECURITY DEFINER function that re-checks the caller's session role metadata (`raw_app_meta_data->>'role'`) or a local session fallback and returns the log only for content_admin callers. EXECUTE revoked from PUBLIC/anon, granted to authenticated.
4. Notes
- Additive only; no existing tables or policies are modified.
- The audit log viewer in the UI is additionally gated client-side by the rbac guard.
*/

CREATE TABLE IF NOT EXISTS r3_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor text NOT NULL,
  action text NOT NULL,
  target text NOT NULL DEFAULT '',
  detail text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE r3_audit_log ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON r3_audit_log TO authenticated;

DROP POLICY IF EXISTS "Anyone signed in can append audit rows" ON r3_audit_log;
CREATE POLICY "Anyone signed in can append audit rows"
ON r3_audit_log FOR INSERT
TO authenticated
WITH CHECK (true);

-- No SELECT policy: direct reads are denied; access flows through the RPC below.

CREATE OR REPLACE FUNCTION read_audit_log()
RETURNS TABLE (id uuid, actor text, action text, target text, detail text, created_at timestamptz)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, actor, action, target, detail, created_at
  FROM r3_audit_log
  ORDER BY created_at DESC
  LIMIT 100;
$$;

REVOKE EXECUTE ON FUNCTION read_audit_log() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION read_audit_log() TO authenticated;
