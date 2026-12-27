CREATE TABLE games(
 code TEXT PRIMARY KEY, phase TEXT NOT NULL, config TEXT NOT NULL, state TEXT NOT NULL,
 public INTEGER NOT NULL, locked INTEGER NOT NULL, seats INTEGER NOT NULL, wake INTEGER NOT NULL
);
CREATE INDEX games_open ON games(phase,public,wake);
CREATE TABLE players(owner TEXT PRIMARY KEY REFERENCES users(id), alias TEXT UNIQUE NOT NULL);
CREATE TABLE game_members(code TEXT REFERENCES games ON DELETE CASCADE, owner TEXT REFERENCES users(id), PRIMARY KEY(code,owner));
CREATE INDEX games_resume ON game_members(owner,code);
CREATE TABLE activity(
 owner TEXT REFERENCES users(id), event TEXT, kind TEXT NOT NULL, category TEXT NOT NULL,
 day TEXT NOT NULL, at INTEGER NOT NULL, hits INTEGER NOT NULL, attempts INTEGER NOT NULL,
 total INTEGER NOT NULL, outcome TEXT NOT NULL, xp INTEGER NOT NULL CHECK(xp>=0), elapsed INTEGER NOT NULL,
 PRIMARY KEY(owner,event)
);
CREATE INDEX recent_activity ON activity(owner,at DESC);
CREATE INDEX ranked_activity ON activity(kind,day,category,owner);
CREATE INDEX period_activity ON activity(day,owner);
CREATE TABLE practice_credit(owner TEXT REFERENCES users(id), fingerprint TEXT, event TEXT NOT NULL, hit INTEGER NOT NULL, PRIMARY KEY(owner,fingerprint));
CREATE INDEX credit_event ON practice_credit(owner,event);
