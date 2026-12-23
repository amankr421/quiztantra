CREATE TRIGGER change_admin_permissions AFTER INSERT ON audit
WHEN NEW.action IN ('grant_admin','restrict_admin') BEGIN
 SELECT CASE WHEN NEW.detail NOT IN ('users.manage','audit.read') THEN RAISE(ABORT,'permission denied') END;
 DELETE FROM role_permissions WHERE role='admin' AND permission=NEW.detail AND NEW.action='restrict_admin';
 INSERT INTO role_permissions SELECT 'admin',NEW.detail WHERE NEW.action='grant_admin';
 UPDATE users SET epoch=epoch+1 WHERE id IN (SELECT user_id FROM user_roles WHERE role='admin');
END;
