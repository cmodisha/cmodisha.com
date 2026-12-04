-- Public contribution & reader document submissions (Word .docx/.doc and PDF .pdf)
-- Tables: public_submissions, submission_file_chunks

CREATE TABLE IF NOT EXISTS public_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contributor_name TEXT NOT NULL,
  contributor_email TEXT NOT NULL,
  title TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'en',
  category TEXT,
  notes TEXT,
  source_page TEXT,
  file_name TEXT NOT NULL,
  file_ext TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_public_submissions_created_at ON public_submissions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_public_submissions_status ON public_submissions(status);
CREATE INDEX IF NOT EXISTS idx_public_submissions_file_ext ON public_submissions(file_ext);

CREATE TABLE IF NOT EXISTS submission_file_chunks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id INTEGER NOT NULL,
  chunk_index INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  FOREIGN KEY (submission_id) REFERENCES public_submissions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_submission_file_chunks_sub_idx ON submission_file_chunks(submission_id, chunk_index);
