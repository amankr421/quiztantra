CREATE TABLE attempts(
 id TEXT PRIMARY KEY,
 release TEXT NOT NULL REFERENCES releases(id),
 student TEXT NOT NULL REFERENCES users(id),
 ordinal INTEGER NOT NULL CHECK(ordinal>0),
 started INTEGER NOT NULL,
 deadline INTEGER NOT NULL,
 finished INTEGER,
 summary TEXT CHECK(summary IS NULL OR json_valid(summary)),
 responses TEXT CHECK(responses IS NULL OR json_valid(responses)),
 released INTEGER,
 UNIQUE(release,student,ordinal)
);
CREATE UNIQUE INDEX one_active ON attempts(student,release) WHERE finished IS NULL;
CREATE INDEX exam_history ON attempts(student,started DESC);
CREATE INDEX exam_results ON attempts(release,finished);
