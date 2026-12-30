-- Materialize public labels only. Availability and owner status stay live.
CREATE TABLE discovery_labels(
 work TEXT PRIMARY KEY REFERENCES works(id) ON DELETE CASCADE,
 size INTEGER NOT NULL, language TEXT NOT NULL, tags TEXT NOT NULL
);
CREATE VIEW eligible_labels AS
 SELECT ot.work, count(*) size,
 CASE WHEN count(DISTINCT b.content_language)=1 THEN min(b.content_language) ELSE 'mixed' END language,
 json_group_array(DISTINCT json_extract(b.doc,'$.tags')) tags
 FROM official_tests ot JOIN official_bank b ON b.id=ot.source
 GROUP BY ot.work HAVING min(b.published=1 AND b.archived=0 AND b.reviewer IS NOT NULL)=1;
INSERT INTO discovery_labels SELECT * FROM eligible_labels;
CREATE TRIGGER discovery_release AFTER INSERT ON releases WHEN NEW.official=1 BEGIN
 INSERT OR REPLACE INTO discovery_labels SELECT * FROM eligible_labels WHERE work=NEW.work;
END;
CREATE TRIGGER discovery_revoke AFTER UPDATE OF published,archived,reviewer,doc ON official_bank
WHEN NEW.published=0 OR NEW.archived<>0 OR NEW.reviewer IS NULL OR NEW.doc<>OLD.doc BEGIN
 DELETE FROM discovery_labels WHERE work IN (SELECT work FROM official_tests WHERE source=OLD.id);
END;
CREATE TRIGGER discovery_unlink AFTER DELETE ON official_tests BEGIN
 DELETE FROM discovery_labels WHERE work=OLD.work;
END;
