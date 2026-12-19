/*
# Add R3 assessment + content admin tables

1. New Tables
- `r3_assessment_attempts` — one row per learner per pre/post test attempt:
  - `id` (uuid, primary key, default gen_random_uuid())
  - `user_id` (uuid, defaults to the authenticated user; nullable so demo/synthetic cohort rows can be inserted without a real account)
  - `learner_name` (text) — display label (demo learners use clearly labeled synthetic names)
  - `card_id` (text) — which content card/topic the test belongs to
  - `kind` (text: 'pre' | 'post') — which test
  - `score` (integer 0-10) — raw score
  - `is_demo` (boolean, default false) — marks synthetic/no-PII demo rows
  - `created_at` (timestamptz, default now())
- `r3_teacher_cards` — teacher-submitted content cards with an approval gate:
  - `id` (text, primary key) — client-generated stable id (e.g. `tc-...`)
  - `title`, `topic` (text)
  - `source_text` (text)
  - `facts` (jsonb) — array of { claim, citation }
  - `status` (text: 'pending_approval' | 'approved' | 'rejected', default 'pending_approval')
  - `submitted_by` (text, display label of the teacher)
  - `created_at`, `updated_at` (timestamptz)
2. Security
- Enable RLS on both tables.
- `r3_assessment_attempts`: the app is signed-in (profiles/auth flow exists), so policies are scoped TO authenticated. Owner-scoped SELECT/INSERT for real attempts (auth.uid() = user_id). Demo rows carry `user_id = null` and `is_demo = true`; to keep the demo cohort visible to all signed-in users without widening ownership semantics, a separate SELECT policy exposes only rows where `is_demo = true`.
- `r3_teacher_cards`: SELECT/INSERT/UPDATE granted to authenticated — any signed-in teacher/admin in this demo can submit cards and act on the approval queue (status changes flow through UPDATE). Scope: all authenticated users (single-teacher-demo model, matches how leagues/participants already behave).
3. Grants
- GRANT SELECT, INSERT on attempts; SELECT, INSERT, UPDATE on teacher cards, TO authenticated.
- service_role is not needed by any current edge function; none touch these tables.
4. Notes
- Both engines mirror to localStorage so the demo works with zero network.
- No destructive changes; purely additive tables.
*/

CREATE TABLE IF NOT EXISTS r3_assessment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  learner_name text NOT NULL,
  card_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('pre', 'post')),
  score int NOT NULL CHECK (score >= 0 AND score <= 10),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE r3_assessment_attempts ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON r3_assessment_attempts TO authenticated;

DROP POLICY IF EXISTS "Users can view own attempts" ON r3_assessment_attempts;
CREATE POLICY "Users can view own attempts"
ON r3_assessment_attempts FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own attempts" ON r3_assessment_attempts;
CREATE POLICY "Users can insert own attempts"
ON r3_assessment_attempts FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone signed in can view demo attempts" ON r3_assessment_attempts;
CREATE POLICY "Anyone signed in can view demo attempts"
ON r3_assessment_attempts FOR SELECT
TO authenticated
USING (is_demo = true);

CREATE TABLE IF NOT EXISTS r3_teacher_cards (
  id text PRIMARY KEY,
  title text NOT NULL,
  topic text NOT NULL,
  source_text text NOT NULL DEFAULT '',
  facts jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'approved', 'rejected')),
  submitted_by text NOT NULL DEFAULT 'Teacher',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE r3_teacher_cards ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON r3_teacher_cards TO authenticated;

DROP POLICY IF EXISTS "Anyone signed in can view teacher cards" ON r3_teacher_cards;
CREATE POLICY "Anyone signed in can view teacher cards"
ON r3_teacher_cards FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone signed in can submit teacher cards" ON r3_teacher_cards;
CREATE POLICY "Anyone signed in can submit teacher cards"
ON r3_teacher_cards FOR INSERT
TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone signed in can update teacher cards" ON r3_teacher_cards;
CREATE POLICY "Anyone signed in can update teacher cards"
ON r3_teacher_cards FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);
