/*
# Enforce content_admin check on read_audit_log RPC

1. Functions modified
- `read_audit_log()` — previously returned all audit rows to any authenticated caller. Now it verifies the caller's JWT `app_metadata.role` equals 'content_admin' (server-authoritative, from app metadata which users cannot edit) and returns an empty set otherwise.
2. Security changes
- Function body now filters on `auth.jwt() -> 'app_metadata' ->> 'role'`; no grant changes.
3. Notes
- Demo sessions whose role lives only in the local browser session cannot read the remote log by design; the app keeps a local audit mirror for the demo flow.
- Additive/idempotent: CREATE OR REPLACE, same grants as before.
*/

CREATE OR REPLACE FUNCTION read_audit_log()
RETURNS TABLE (id uuid, actor text, action text, target text, detail text, created_at timestamptz)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, actor, action, target, detail, created_at
  FROM r3_audit_log
  WHERE COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', 'learner') = 'content_admin'
  ORDER BY created_at DESC
  LIMIT 100;
$$;
