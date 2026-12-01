/*
# Human Bingo schema (single-tenant, no auth)

1. New Tables
- `questions` — pool of bingo challenges created by the admin.
  - `id` (uuid, pk)
  - `text` (text, not null) — the challenge prompt shown on a square.
  - `created_at` (timestamptz)
- `participants` — people who joined the game by entering their name.
  - `id` (uuid, pk)
  - `name` (text, not null)
  - `bingo` (boolean, default false) — whether they have completed a line.
  - `bingo_at` (timestamptz, nullable) — when they first hit bingo.
  - `created_at` (timestamptz)
- `cards` — each participant's 5x5 card. Stores the per-cell question assignment.
  - `id` (uuid, pk)
  - `participant_id` (uuid, fk -> participants, on delete cascade)
  - `cell0`..`cell24` (uuid, nullable, fk -> questions) — the question id for each
    of the 25 cells. cell12 is the FREE space and is always null.
  - `created_at` (timestamptz)
- `marks` — which squares a participant has marked complete.
  - `id` (uuid, pk)
  - `card_id` (uuid, fk -> cards, on delete cascade)
  - `cell_index` (int, 0..24)
  - `marked_at` (timestamptz)
  - unique (card_id, cell_index)
- `game_state` — single row controlling the game. Always one row (id = 1).
  - `id` (int, pk, default 1)
  - `status` (text, default 'not_started') — 'not_started' | 'in_progress' | 'ended'
  - `admin_code` (text, not null) — gate code for admin access.
  - `updated_at` (timestamptz)

2. Security
- Enable RLS on every table.
- Grant CRUD to anon + authenticated (no-auth, intentionally shared data).
- All policies use USING (true) / WITH CHECK (true) because the data is
  intentionally public/shared across all participants for a live event.
- game_state is readable by all but writes are restricted to a known admin
  code check via the application layer (the admin code is stored in this row).

3. Notes
- cell12 is reserved as the FREE space; cards store null there and it is
  auto-marked by the application.
- A unique constraint on marks (card_id, cell_index) prevents double marks.
*/

CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON questions TO anon, authenticated;

DROP POLICY IF EXISTS "read_questions" ON questions;
CREATE POLICY "read_questions" ON questions FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_questions" ON questions;
CREATE POLICY "insert_questions" ON questions FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_questions" ON questions;
CREATE POLICY "update_questions" ON questions FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_questions" ON questions;
CREATE POLICY "delete_questions" ON questions FOR DELETE
TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  bingo boolean NOT NULL DEFAULT false,
  bingo_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE participants ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON participants TO anon, authenticated;

DROP POLICY IF EXISTS "read_participants" ON participants;
CREATE POLICY "read_participants" ON participants FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_participants" ON participants;
CREATE POLICY "insert_participants" ON participants FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_participants" ON participants;
CREATE POLICY "update_participants" ON participants FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_participants" ON participants;
CREATE POLICY "delete_participants" ON participants FOR DELETE
TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  cell0 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell1 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell2 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell3 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell4 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell5 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell6 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell7 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell8 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell9 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell10 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell11 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell12 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell13 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell14 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell15 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell16 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell17 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell18 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell19 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell20 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell21 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell22 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell23 uuid REFERENCES questions(id) ON DELETE SET NULL,
  cell24 uuid REFERENCES questions(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cards ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON cards TO anon, authenticated;

DROP POLICY IF EXISTS "read_cards" ON cards;
CREATE POLICY "read_cards" ON cards FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_cards" ON cards;
CREATE POLICY "insert_cards" ON cards FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_cards" ON cards;
CREATE POLICY "update_cards" ON cards FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_cards" ON cards;
CREATE POLICY "delete_cards" ON cards FOR DELETE
TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id uuid NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  cell_index int NOT NULL CHECK (cell_index >= 0 AND cell_index < 25),
  marked_at timestamptz DEFAULT now(),
  UNIQUE (card_id, cell_index)
);

ALTER TABLE marks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON marks TO anon, authenticated;

DROP POLICY IF EXISTS "read_marks" ON marks;
CREATE POLICY "read_marks" ON marks FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_marks" ON marks;
CREATE POLICY "insert_marks" ON marks FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "delete_marks" ON marks;
CREATE POLICY "delete_marks" ON marks FOR DELETE
TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS game_state (
  id int PRIMARY KEY DEFAULT 1,
  status text NOT NULL DEFAULT 'not_started',
  admin_code text NOT NULL DEFAULT 'strangersmeet',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE game_state ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE ON game_state TO anon, authenticated;

DROP POLICY IF EXISTS "read_game_state" ON game_state;
CREATE POLICY "read_game_state" ON game_state FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "update_game_state" ON game_state;
CREATE POLICY "update_game_state" ON game_state FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

-- Seed the single game_state row and some starter questions.
INSERT INTO game_state (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO questions (text) VALUES
  ('Has traveled to another continent'),
  ('Speaks more than two languages'),
  ('Plays a musical instrument'),
  ('Has a pet cat'),
  ('Has a pet dog'),
  ('Is left-handed'),
  ('Has run a marathon'),
  ('Prefers tea over coffee'),
  ('Has read a book this month'),
  ('Can whistle'),
  ('Has met someone famous'),
  ('Loves spicy food'),
  ('Has gone skydiving or wants to'),
  ('Rides a bike to work'),
  ('Has a birthday this month'),
  ('Can solve a Rubik''s cube'),
  ('Has a tattoo'),
  ('Grew up in a small town'),
  ('Has more than two siblings'),
  ('Volunteers for a cause'),
  ('Has gone camping this year'),
  ('Can juggle'),
  ('Is a morning person'),
  ('Has visited more than five countries'),
  ('Plays a team sport'),
  ('Has a garden'),
  ('Knows how to sew'),
  ('Has broken a bone'),
  ('Loves karaoke'),
  ('Can cook a meal from scratch')
ON CONFLICT DO NOTHING;
