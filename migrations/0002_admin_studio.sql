-- Admin Control Center & AI Publishing Studio tables
-- Tables: broadcast_logs, article_drafts

CREATE TABLE IF NOT EXISTS broadcast_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL,
  target_lang TEXT NOT NULL,
  title TEXT NOT NULL,
  target_url TEXT,
  sent_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  pruned_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_broadcast_logs_created_at ON broadcast_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS article_drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL,
  category TEXT,
  pub_date TEXT,
  tags TEXT,
  featured INTEGER DEFAULT 0,
  en_title TEXT,
  en_description TEXT,
  en_body TEXT,
  or_title TEXT,
  or_description TEXT,
  or_body TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_article_drafts_updated_at ON article_drafts(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_article_drafts_slug ON article_drafts(slug);
