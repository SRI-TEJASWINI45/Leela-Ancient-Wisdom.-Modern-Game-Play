/*
# Add r1_elo table for adaptive difficulty (R2)

1. New Tables
- `r1_elo` — one row per signed-in player, holding the adaptive-difficulty state used by the R1 micro-games:
  - `user_id` (uuid, primary key, defaults to the authenticated user — matches the sign-in model used by `profiles`)
  - `elo_rating` (integer, default 1200) — player skill rating; moves up after 3 consecutive right answers, down after 3 consecutive wrong answers
  - `right_streak` (integer, default 0) — consecutive correct answers since the last step
  - `wrong_streak` (integer, default 0) — consecutive wrong answers since the last step
  - `updated_at` (timestamptz, default now())
2. Security
- Enable RLS on `r1_elo`.
- Grant SELECT, INSERT, UPDATE to `authenticated` (the app requires sign-in; anon never reads or writes this table).
- Owner-scoped policies: each authenticated user can select, insert, and update only their own row (`auth.uid() = user_id`). No deletes are exposed.
3. Notes
- The frontend always mirrors Elo state to localStorage, so the games keep working offline or if a remote write fails — same pattern as the existing R1 progress code.
- No data is migrated or backfilled; new rows start at the default 1200 rating.
*/

CREATE TABLE IF NOT EXISTS r1_elo (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  elo_rating int NOT NULL DEFAULT 1200,
  right_streak int NOT NULL DEFAULT 0,
  wrong_streak int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE r1_elo ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON r1_elo TO authenticated;

DROP POLICY IF EXISTS "Users can view own elo" ON r1_elo;
CREATE POLICY "Users can view own elo"
ON r1_elo FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own elo" ON r1_elo;
CREATE POLICY "Users can insert own elo"
ON r1_elo FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own elo" ON r1_elo;
CREATE POLICY "Users can update own elo"
ON r1_elo FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
