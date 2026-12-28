CREATE TABLE content_packs (
 id TEXT PRIMARY KEY,
 title TEXT NOT NULL,
 category INTEGER NOT NULL REFERENCES taxonomy(id),
 difficulty TEXT NOT NULL CHECK(difficulty IN ('Easy','Medium','Hard')),
 language TEXT NOT NULL CHECK(language IN ('en','hi')),
 minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 180),
 penalty REAL NOT NULL CHECK(penalty BETWEEN 0 AND 1),
 payload TEXT NOT NULL CHECK(json_valid(payload) AND json_array_length(payload) BETWEEN 1 AND 50),
 revision TEXT NOT NULL UNIQUE,
 published_work TEXT UNIQUE REFERENCES works(id)
);
CREATE INDEX content_queue ON content_packs(published_work,category,id);
CREATE INDEX official_filter ON official_bank(json_extract(doc,'$.category'),json_extract(doc,'$.difficulty'),id) WHERE published=1 AND archived=0 AND reviewer IS NOT NULL;
CREATE TABLE practice_seen(owner TEXT REFERENCES users(id),question TEXT REFERENCES official_bank(id),seen INTEGER NOT NULL,PRIMARY KEY(owner,question));
