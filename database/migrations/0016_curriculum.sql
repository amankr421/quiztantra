-- Fail rather than retag an unrelated local category.
INSERT INTO taxonomy(id,depth,name) VALUES (29,0,'Vocabulary and Terminology');
CREATE TABLE content_pack_history(
 revision TEXT PRIMARY KEY, id TEXT NOT NULL, title TEXT NOT NULL,category INTEGER NOT NULL,
 difficulty TEXT NOT NULL,language TEXT NOT NULL,minutes INTEGER NOT NULL,penalty REAL NOT NULL,
 payload TEXT NOT NULL, superseded_at INTEGER DEFAULT(unixepoch())
);
CREATE TRIGGER archive_pack_revision BEFORE UPDATE OF revision ON content_packs
WHEN OLD.revision<>NEW.revision
BEGIN
 SELECT CASE WHEN OLD.published_work IS NOT NULL THEN RAISE(ABORT,'Published edition is immutable') END;
 INSERT INTO content_pack_history(revision,id,title,category,difficulty,language,minutes,penalty,payload)
 VALUES(OLD.revision,OLD.id,OLD.title,OLD.category,OLD.difficulty,OLD.language,OLD.minutes,OLD.penalty,OLD.payload);
END;
CREATE INDEX official_category_level ON official_bank(json_extract(doc,'$.category'),json_extract(doc,'$.difficulty'),content_language) WHERE published=1 AND archived=0 AND reviewer IS NOT NULL;
