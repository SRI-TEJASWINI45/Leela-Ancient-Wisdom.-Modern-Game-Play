CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('learner', 'teacher', 'content_admin')),
  elo_rating INT DEFAULT 1000,
  streak INT DEFAULT 0,
  points INT DEFAULT 0
);

CREATE TABLE content_cards (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  source_text TEXT NOT NULL,
  status TEXT DEFAULT 'draft',
  created_by INT REFERENCES users(id)
);

CREATE TABLE game_items (
  id SERIAL PRIMARY KEY,
  card_id INT REFERENCES content_cards(id),
  game_type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  answer TEXT NOT NULL,
  citation TEXT NOT NULL,
  fact_status TEXT DEFAULT 'pending',
  difficulty INT DEFAULT 1000
);

CREATE TABLE assessments (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id),
  card_id INT REFERENCES content_cards(id),
  kind TEXT CHECK (kind IN ('pre', 'post')),
  score INT NOT NULL
);

CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id),
  action TEXT NOT NULL,
  target TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
