-- Unix seconds throughout. One effective role per membership for Phase 2.
CREATE TABLE users(
 id TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended','deletion_requested')),
 verified_at INTEGER, created_at INTEGER NOT NULL DEFAULT(unixepoch()),
 accepted_at INTEGER NOT NULL, notice_version TEXT NOT NULL, epoch INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX users_status ON users(status,created_at);
CREATE TABLE profiles(user_id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, name TEXT NOT NULL, updated_at INTEGER DEFAULT(unixepoch()));
CREATE TABLE preferences(user_id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, theme TEXT NOT NULL DEFAULT 'system' CHECK(theme IN ('light','dark','system')));
CREATE TABLE roles(name TEXT PRIMARY KEY, rank INTEGER NOT NULL UNIQUE);
INSERT INTO roles VALUES ('student',0),('teacher',1),('admin',2),('super_admin',3);
CREATE TABLE permissions(name TEXT PRIMARY KEY);
INSERT INTO permissions VALUES('quiz.private'),('class.host'),('users.read'),('users.manage'),('audit.read'),('roles.grant');
CREATE TABLE role_permissions(role TEXT REFERENCES roles,permission TEXT REFERENCES permissions, PRIMARY KEY(role,permission));
INSERT INTO role_permissions SELECT name,'quiz.private' FROM roles;
INSERT INTO role_permissions SELECT name,'class.host' FROM roles WHERE rank>=1;
INSERT INTO role_permissions SELECT roles.name,permissions.name FROM roles CROSS JOIN permissions WHERE rank>=2 AND permissions.name IN ('users.read','users.manage','audit.read');
INSERT INTO role_permissions VALUES('super_admin','roles.grant');
CREATE TABLE user_roles(user_id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,role TEXT NOT NULL REFERENCES roles);
CREATE INDEX role_members ON user_roles(role);
CREATE TABLE credentials(user_id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, encoded TEXT NOT NULL, changed_at INTEGER NOT NULL DEFAULT(unixepoch()));
CREATE TABLE passkeys(user_id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, credential_id TEXT UNIQUE NOT NULL, public_key TEXT NOT NULL, counter INTEGER NOT NULL);
CREATE TABLE sessions(
 id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 digest TEXT NOT NULL UNIQUE, epoch INTEGER NOT NULL, created_at INTEGER DEFAULT(unixepoch()),
 last_seen INTEGER NOT NULL DEFAULT(unixepoch()),expires_at INTEGER NOT NULL,
 remembered INTEGER NOT NULL, mfa INTEGER NOT NULL DEFAULT 0, challenge TEXT, challenge_until INTEGER
);
CREATE INDEX sessions_by_user ON sessions(user_id);
CREATE INDEX sessions_expiry ON sessions(expires_at);
CREATE TABLE tokens(
 digest TEXT PRIMARY KEY NOT NULL,user_id TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 purpose TEXT NOT NULL CHECK(purpose IN ('verify','reset')), created_at INTEGER DEFAULT(unixepoch()),expires_at INTEGER NOT NULL,
 UNIQUE(user_id,purpose)
);
CREATE INDEX tokens_expiry ON tokens(expires_at);
CREATE TABLE security_events(id INTEGER PRIMARY KEY,user_id TEXT REFERENCES users ON DELETE SET NULL,event TEXT NOT NULL,at INTEGER DEFAULT(unixepoch()));
CREATE INDEX user_events ON security_events(user_id,at);
CREATE TABLE audit(id INTEGER PRIMARY KEY,actor TEXT REFERENCES users ON DELETE SET NULL,target TEXT REFERENCES users ON DELETE SET NULL,action TEXT NOT NULL,detail TEXT,at INTEGER DEFAULT(unixepoch()));
CREATE INDEX audit_target ON audit(target,at);
CREATE TABLE deletion_requests(user_id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,requested_at INTEGER DEFAULT(unixepoch()));
CREATE TABLE limits(bucket TEXT PRIMARY KEY,hits INTEGER NOT NULL,until INTEGER NOT NULL);
CREATE INDEX limit_expiry ON limits(until);

CREATE TRIGGER new_account AFTER INSERT ON users BEGIN
 INSERT INTO user_roles VALUES(NEW.id,'student');
 INSERT INTO preferences(user_id) VALUES(NEW.id);
 INSERT INTO security_events(user_id,event) VALUES(NEW.id,'registered');
END;
CREATE TRIGGER verify_once AFTER UPDATE OF verified_at ON users BEGIN
 DELETE FROM tokens WHERE user_id=NEW.id AND purpose='verify';
 INSERT INTO security_events(user_id,event) VALUES(NEW.id,'verified');
END;
CREATE TRIGGER invalidate_password AFTER UPDATE OF encoded ON credentials BEGIN
 UPDATE users SET epoch=epoch+1 WHERE id=NEW.user_id;
 INSERT INTO security_events(user_id,event) VALUES(NEW.user_id,'password_changed');
END;
CREATE TRIGGER invalidate_role AFTER UPDATE OF role ON user_roles BEGIN
 UPDATE users SET epoch=epoch+1 WHERE id=NEW.user_id;
END;
CREATE TRIGGER invalidate_status AFTER UPDATE OF status ON users BEGIN
 UPDATE users SET epoch=epoch+1 WHERE id=NEW.id;
 INSERT INTO deletion_requests(user_id) SELECT NEW.id WHERE NEW.status='deletion_requested';
END;
CREATE TRIGGER revoke_epoch AFTER UPDATE OF epoch ON users BEGIN
 DELETE FROM sessions WHERE user_id=NEW.id;
 DELETE FROM tokens WHERE user_id=NEW.id;
END;
CREATE TRIGGER keep_super_role BEFORE UPDATE OF role ON user_roles
WHEN OLD.role='super_admin' AND NEW.role!='super_admin' AND NOT EXISTS(
 SELECT 1 FROM users JOIN user_roles ON id=user_id WHERE status='active' AND role='super_admin' AND id!=OLD.user_id
) BEGIN SELECT RAISE(ABORT,'last super'); END;
CREATE TRIGGER keep_super_status BEFORE UPDATE OF status ON users
WHEN NEW.status!='active' AND EXISTS(SELECT 1 FROM user_roles WHERE user_id=OLD.id AND role='super_admin')
AND NOT EXISTS(SELECT 1 FROM users JOIN user_roles ON id=user_id WHERE status='active' AND role='super_admin' AND id!=OLD.id)
BEGIN SELECT RAISE(ABORT,'last super'); END;
CREATE TRIGGER admin_requires_factor BEFORE UPDATE OF role ON user_roles WHEN NEW.role IN ('admin','super_admin')
AND NOT EXISTS(SELECT 1 FROM users JOIN passkeys ON users.id=passkeys.user_id WHERE users.id=NEW.user_id AND verified_at IS NOT NULL AND status='active')
BEGIN SELECT RAISE(ABORT,'factor required'); END;
CREATE TRIGGER admin_change AFTER INSERT ON audit WHEN NEW.action IN ('suspend','restore','revoke','role','bootstrap') BEGIN
 UPDATE users SET status='suspended' WHERE id=NEW.target AND NEW.action='suspend';
 UPDATE users SET status='active' WHERE id=NEW.target AND NEW.action='restore';
 UPDATE users SET epoch=epoch+1 WHERE id=NEW.target AND NEW.action='revoke';
 UPDATE user_roles SET role=NEW.detail WHERE user_id=NEW.target AND NEW.action IN ('role','bootstrap');
END;
