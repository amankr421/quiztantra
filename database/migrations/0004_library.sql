ALTER TABLE releases ADD COLUMN official INTEGER NOT NULL DEFAULT 0 CHECK(official IN (0,1));
CREATE TABLE saved_releases(user_id TEXT REFERENCES users ON DELETE CASCADE,release TEXT REFERENCES releases ON DELETE CASCADE,created INTEGER DEFAULT(unixepoch()),PRIMARY KEY(user_id,release));
CREATE INDEX release_history ON releases(work,created);
CREATE TRIGGER official_log AFTER UPDATE OF official ON releases WHEN NEW.official=1 AND OLD.official=0 BEGIN
 INSERT INTO audit(actor,target,action,detail) SELECT NEW.reviewer,owner,'designate_official',NEW.id FROM works WHERE id=NEW.work;
END;
