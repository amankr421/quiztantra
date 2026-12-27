CREATE TABLE blueprints(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users,version INTEGER NOT NULL,doc TEXT NOT NULL,status TEXT NOT NULL,updated INTEGER NOT NULL);
CREATE INDEX blueprint_owner ON blueprints(owner,updated);
CREATE TABLE game_reviews(id TEXT REFERENCES blueprints,version INTEGER,moderator TEXT REFERENCES users,decision TEXT,at INTEGER,PRIMARY KEY(id,version));
CREATE TABLE gamer(owner TEXT PRIMARY KEY REFERENCES users,name TEXT UNIQUE COLLATE NOCASE,avatar TEXT NOT NULL);
CREATE TABLE records(owner TEXT REFERENCES users,event TEXT,mode TEXT,custom INTEGER,score REAL,topic TEXT,day TEXT,PRIMARY KEY(owner,event));
INSERT INTO records SELECT a.owner,a.event,'Quiz Battle',0,a.hits,json_extract(g.config,'$.topic'),a.day FROM activity a JOIN games g ON g.code=a.event WHERE a.kind='Battle';
CREATE INDEX record_scores ON records(custom,mode,score DESC);
CREATE INDEX record_owner ON records(owner,mode,custom,day);
CREATE INDEX activity_mode ON activity(owner,kind,at);
