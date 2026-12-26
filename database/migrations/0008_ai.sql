-- Only owner-authored settings and validated drafts belong in history.
CREATE TABLE ai_drafts(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id), version INTEGER NOT NULL DEFAULT 1,
 settings TEXT NOT NULL CHECK(json_valid(settings)), items TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(items)),
 goal INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'Ready', quiz TEXT,
 updated INTEGER NOT NULL DEFAULT(unixepoch()), lease INTEGER NOT NULL DEFAULT 0, token TEXT
);
CREATE INDEX ai_history ON ai_drafts(owner,updated DESC);
CREATE TABLE ai_usage(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id), day INTEGER NOT NULL, outcome TEXT NOT NULL DEFAULT 'reserved'
);
CREATE INDEX ai_usage_day ON ai_usage(day,owner);
CREATE UNIQUE INDEX ai_running ON ai_drafts(owner) WHERE lease>0;
