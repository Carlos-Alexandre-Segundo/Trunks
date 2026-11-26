CREATE TABLE plans (
  id TEXT PRIMARY KEY NOT NULL,
  modality TEXT NOT NULL,
  format TEXT NOT NULL,
  title TEXT NOT NULL,
  schedule TEXT NOT NULL,
  frequency TEXT NOT NULL,
  price_cents INTEGER,
  billing TEXT NOT NULL,
  location TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  CHECK (price_cents IS NULL OR price_cents >= 0)
);
--> statement-breakpoint
CREATE TABLE inquiries (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  modality TEXT NOT NULL,
  format TEXT NOT NULL,
  plan_id TEXT,
  plan_title TEXT NOT NULL,
  preferred_schedule TEXT NOT NULL,
  goal TEXT NOT NULL,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Novo',
  user_id TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE fight_videos (
  fight_id TEXT PRIMARY KEY NOT NULL,
  url TEXT NOT NULL
);
CREATE TABLE login_attempts (
  id TEXT PRIMARY KEY NOT NULL,
  created_at TEXT NOT NULL
);
