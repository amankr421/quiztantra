INSERT INTO roles VALUES('moderator',4);
INSERT INTO permissions VALUES('operations.read'),('platform.manage');
INSERT INTO role_permissions VALUES('moderator','quiz.private'),('moderator','content.review'),('admin','operations.read'),('super_admin','operations.read'),('super_admin','platform.manage');
CREATE TRIGGER moderator_factor BEFORE UPDATE OF role ON user_roles WHEN NEW.role='moderator'
AND NOT EXISTS(SELECT 1 FROM users JOIN passkeys ON users.id=passkeys.user_id WHERE users.id=NEW.user_id AND verified_at IS NOT NULL AND status='active')
BEGIN SELECT RAISE(ABORT,'factor required'); END;
CREATE TABLE platform(id INTEGER PRIMARY KEY CHECK(id=1),version INTEGER NOT NULL,doc TEXT NOT NULL CHECK(json_valid(doc)));
CREATE TABLE notices(id TEXT PRIMARY KEY,version INTEGER NOT NULL,title TEXT NOT NULL,message TEXT NOT NULL,kind TEXT NOT NULL,audience TEXT NOT NULL,starts INTEGER NOT NULL,expires INTEGER,published INTEGER NOT NULL,dismissible INTEGER NOT NULL);
CREATE INDEX notice_window ON notices(published,starts);
CREATE TABLE official_bank(id TEXT PRIMARY KEY,version INTEGER NOT NULL DEFAULT 1,doc TEXT NOT NULL CHECK(json_valid(doc)),fingerprint TEXT NOT NULL UNIQUE,editor TEXT NOT NULL REFERENCES users,reviewer TEXT REFERENCES users,archived INTEGER NOT NULL DEFAULT 0,updated INTEGER DEFAULT(unixepoch()));
CREATE INDEX official_lookup ON official_bank(archived,updated);
CREATE TABLE flags(id TEXT PRIMARY KEY,actor TEXT NOT NULL REFERENCES users,kind TEXT NOT NULL,resource TEXT NOT NULL,reason TEXT NOT NULL,created INTEGER DEFAULT(unixepoch()),UNIQUE(actor,kind,resource));
CREATE TABLE triage(id TEXT PRIMARY KEY,status TEXT NOT NULL,reviewer TEXT NOT NULL REFERENCES users,notes TEXT NOT NULL,updated INTEGER NOT NULL DEFAULT(unixepoch()),version INTEGER NOT NULL);
CREATE TABLE exclusions(owner TEXT REFERENCES users,event TEXT,actor TEXT NOT NULL REFERENCES users,reason TEXT NOT NULL,at INTEGER DEFAULT(unixepoch()),PRIMARY KEY(owner,event),FOREIGN KEY(owner,event) REFERENCES activity(owner,event));
CREATE INDEX reports_queue ON reports(resolution,created);
CREATE INDEX review_queue ON releases(state,access,created);
CREATE INDEX designs_queue ON blueprints(status,updated);
CREATE INDEX admin_users ON users(created_at,id);
CREATE INDEX admin_attempts ON attempts(started);
CREATE INDEX admin_practice ON practice(updated);
CREATE INDEX admin_activity ON activity(at);
CREATE INDEX admin_audit ON audit(action,at);
CREATE INDEX admin_works ON works(kind,deleted,updated);
ALTER TABLE taxonomy ADD COLUMN description TEXT NOT NULL DEFAULT '';
ALTER TABLE taxonomy ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
ALTER TABLE game_reviews ADD COLUMN reason TEXT;
ALTER TABLE audit ADD COLUMN reason TEXT;
CREATE TRIGGER bank_created AFTER INSERT ON official_bank BEGIN
 INSERT INTO audit(actor,action,detail) VALUES(NEW.editor,'official_create',NEW.id);
END;
CREATE TRIGGER bank_changed AFTER UPDATE OF version ON official_bank BEGIN
 INSERT INTO audit(actor,action,detail) VALUES(NEW.editor,'official_edit',NEW.id||' v'||NEW.version);
END;
CREATE TRIGGER game_decided AFTER INSERT ON game_reviews BEGIN
 INSERT INTO audit(actor,action,detail,reason) VALUES(NEW.moderator,'game_'||NEW.decision,NEW.id||' v'||NEW.version,NEW.reason);
END;
CREATE TRIGGER exclude_rank AFTER INSERT ON exclusions BEGIN
 INSERT INTO audit(actor,target,action,detail,reason) VALUES(NEW.actor,NEW.owner,'exclude_rank',NEW.event,NEW.reason);
END;
