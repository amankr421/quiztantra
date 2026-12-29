CREATE TABLE learning_preferences(
 owner TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,
 zone TEXT NOT NULL, personalized INTEGER NOT NULL CHECK(personalized IN (0,1))
);
CREATE TABLE study_goals(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 metric TEXT NOT NULL, period TEXT NOT NULL, subject TEXT NOT NULL,
 target INTEGER NOT NULL CHECK(target>0), paused INTEGER NOT NULL DEFAULT 0,
 created INTEGER NOT NULL, ended INTEGER
);
CREATE INDEX goals_owner ON study_goals(owner,created);
CREATE TABLE learning_collections(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 name TEXT NOT NULL COLLATE NOCASE, UNIQUE(owner,name)
);
CREATE TABLE learning_cards(
 owner TEXT NOT NULL REFERENCES users ON DELETE CASCADE, ref TEXT NOT NULL,
 saved INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '',
 collection TEXT REFERENCES learning_collections ON DELETE SET NULL,
 status TEXT NOT NULL DEFAULT 'open', stage INTEGER NOT NULL DEFAULT 0, due INTEGER,
 version INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(owner,ref)
);
CREATE TABLE revision_events(
 owner TEXT NOT NULL, ref TEXT NOT NULL, version INTEGER NOT NULL,
 at INTEGER NOT NULL, hit INTEGER NOT NULL, PRIMARY KEY(owner,ref,version),
 FOREIGN KEY(owner,ref) REFERENCES learning_cards(owner,ref) ON DELETE CASCADE
);
CREATE INDEX revision_dates ON revision_events(owner,at);
ALTER TABLE practice ADD COLUMN learning_source TEXT;
