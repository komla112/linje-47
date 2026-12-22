CREATE TABLE guide_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision TEXT NOT NULL,
  draft_catalog TEXT,
  live_catalog TEXT,
  last_published TEXT
);

CREATE TABLE guide_images (
  path TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  data BLOB NOT NULL,
  created_at TEXT NOT NULL
);
