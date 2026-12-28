CREATE TABLE staff_factors(user_id TEXT PRIMARY KEY REFERENCES users,secret TEXT NOT NULL,last_step INTEGER NOT NULL,recovery TEXT NOT NULL,changed INTEGER NOT NULL DEFAULT(unixepoch()));
CREATE TABLE staff_invites(user_id TEXT PRIMARY KEY REFERENCES users,role TEXT NOT NULL REFERENCES roles,actor TEXT REFERENCES users,expires INTEGER NOT NULL,epoch INTEGER NOT NULL);
CREATE UNIQUE INDEX first_owner ON staff_invites((1)) WHERE actor IS NULL;
CREATE TABLE staff_setup(user_id TEXT PRIMARY KEY REFERENCES users,ticket TEXT UNIQUE NOT NULL,epoch INTEGER NOT NULL,role TEXT NOT NULL REFERENCES roles,actor TEXT REFERENCES users,secret TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE trusted_browsers(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users,digest TEXT UNIQUE NOT NULL,created INTEGER DEFAULT(unixepoch()),expires INTEGER NOT NULL);
CREATE INDEX trust_owner ON trusted_browsers(user_id,expires);
ALTER TABLE sessions ADD COLUMN strong_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE official_bank ADD COLUMN published INTEGER NOT NULL DEFAULT 0;
CREATE TABLE official_tests(work TEXT REFERENCES works,source TEXT REFERENCES official_bank,PRIMARY KEY(work,source));
CREATE INDEX test_sources ON official_tests(source);
CREATE TRIGGER recall_test AFTER UPDATE OF published ON official_bank WHEN NEW.published=0 AND OLD.published=1 BEGIN
 UPDATE releases SET state='withdrawn' WHERE state='live' AND work IN (SELECT work FROM official_tests WHERE source=NEW.id);
END;
CREATE INDEX public_bank ON official_bank(published,archived,updated);
DROP TRIGGER admin_requires_factor;
DROP TRIGGER moderator_factor;
CREATE TRIGGER staff_requires_factor BEFORE UPDATE OF role ON user_roles WHEN NEW.role IN ('admin','moderator','super_admin') AND NOT EXISTS(SELECT 1 FROM users JOIN staff_factors ON users.id=staff_factors.user_id WHERE users.id=NEW.user_id AND verified_at IS NOT NULL AND status='active')
BEGIN SELECT RAISE(ABORT,'verified authenticator required'); END;
CREATE TRIGGER clear_staff_access AFTER UPDATE OF epoch ON users BEGIN
 DELETE FROM trusted_browsers WHERE user_id=NEW.id;
 DELETE FROM staff_invites WHERE user_id=NEW.id OR actor=NEW.id;
 DELETE FROM staff_setup WHERE user_id=NEW.id OR actor=NEW.id;
END;
CREATE TRIGGER demoted AFTER UPDATE OF role ON user_roles WHEN NEW.role IN ('student','teacher') BEGIN
 DELETE FROM staff_factors WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER staff_invitation AFTER INSERT ON audit WHEN NEW.action='invite_staff' BEGIN
 INSERT OR REPLACE INTO staff_invites SELECT id,NEW.detail,NEW.actor,unixepoch()+86400,epoch FROM users WHERE id=NEW.target;
 DELETE FROM staff_setup WHERE user_id=NEW.target;
END;
CREATE TRIGGER activate_staff AFTER INSERT ON staff_factors WHEN EXISTS(SELECT 1 FROM staff_setup WHERE user_id=NEW.user_id) BEGIN
 INSERT INTO audit(actor,target,action,detail) SELECT actor,user_id,CASE WHEN actor IS NULL THEN 'bootstrap' ELSE 'role' END,role FROM staff_setup WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER official_unpublish AFTER UPDATE OF version,archived ON official_bank BEGIN
 UPDATE official_bank SET published=0 WHERE id=NEW.id;
END;
UPDATE users SET epoch=epoch+1 WHERE id IN (SELECT user_id FROM user_roles WHERE role IN ('admin','moderator','super_admin'));
