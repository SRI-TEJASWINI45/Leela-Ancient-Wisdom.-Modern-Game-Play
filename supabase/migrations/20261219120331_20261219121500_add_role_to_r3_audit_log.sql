/*
# Add role column to r3_audit_log and return it from read_audit_log

1. Modified tables
- `r3_audit_log` — adds a nullable `role` column (text) recording the role the actor held when the action was performed. Existing rows keep NULL (shown as "—" in the UI).
2. Functions modified
- `read_audit_log()` — dropped and recreated so it can return `role`; the content_admin-only check on `auth.jwt() -> 'app_metadata' ->> 'role'` is unchanged. EXECUTE re-granted to authenticated only.
3. Security changes
- RLS, grants, and policies on the table are unchanged (insert-only table; reads flow through the role-checked RPC).
4. Notes
- Additive and idempotent: `ADD COLUMN IF NOT EXISTS`; function recreation preserves the same name and grants.
*/

ALTER TABLE r3_audit_log ADD COLUMN IF NOT EXISTS role text;

DROP FUNCTION IF EXISTS read_audit_log();

CREATE FUNCTION read_audit_log()
RETURNS TABLE (id uuid, actor text, role text, action text, target text, detail text, created_at timestamptz)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, actor, role, action, target, detail, created_at
  FROM r3_audit_log
  WHERE COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', 'learner') = 'content_admin'
  ORDER BY created_at DESC
  LIMIT 200;
$$;

REVOKE EXECUTE ON FUNCTION read_audit_log() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION read_audit_log() TO authenticated;
