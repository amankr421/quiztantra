ALTER TABLE content_packs RENAME TO packs_before_languages;
CREATE TABLE content_packs (
 id TEXT PRIMARY KEY,title TEXT NOT NULL,category INTEGER NOT NULL REFERENCES taxonomy(id),
 difficulty TEXT NOT NULL CHECK(difficulty IN ('Easy','Medium','Hard')),
 language TEXT NOT NULL CHECK(language IN ('en','hi','roman')),
 minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 180),
 penalty REAL NOT NULL CHECK(penalty BETWEEN 0 AND 1),
 payload TEXT NOT NULL CHECK(json_valid(payload) AND json_array_length(payload) BETWEEN 1 AND 50),
 revision TEXT NOT NULL UNIQUE,published_work TEXT UNIQUE REFERENCES works(id)
);
INSERT INTO content_packs SELECT * FROM packs_before_languages;
DROP TABLE packs_before_languages;
CREATE INDEX content_queue ON content_packs(published_work,category,id);
ALTER TABLE official_bank ADD COLUMN content_language TEXT GENERATED ALWAYS AS (
 CASE WHEN instr(','||json_extract(doc,'$.tags')||',',',lang:hi,') THEN 'hi'
 WHEN instr(','||json_extract(doc,'$.tags')||',',',lang:roman,') THEN 'roman'
 WHEN instr(','||json_extract(doc,'$.tags')||',',',lang:en,') THEN 'en' ELSE 'unknown' END
) VIRTUAL;
CREATE INDEX official_language ON official_bank(content_language,json_extract(doc,'$.category'),json_extract(doc,'$.difficulty'),updated DESC,id) WHERE archived=0 AND published=1 AND reviewer IS NOT NULL;
CREATE INDEX official_page ON official_bank(updated DESC,id) WHERE archived=0 AND published=1 AND reviewer IS NOT NULL;
