CREATE TABLE practice(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id),
 settings TEXT NOT NULL, questions TEXT NOT NULL, progress TEXT NOT NULL,
 rev INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL, finished INTEGER NOT NULL DEFAULT 0,
 summary TEXT, share TEXT UNIQUE
);
CREATE INDEX practice_history ON practice(owner,updated DESC);
CREATE TABLE ai_seen(
 owner TEXT NOT NULL REFERENCES users(id), fingerprint TEXT NOT NULL, draft TEXT NOT NULL REFERENCES ai_drafts(id) ON DELETE CASCADE,
 PRIMARY KEY(owner,fingerprint)
);
CREATE INDEX ai_seen_draft ON ai_seen(draft);
