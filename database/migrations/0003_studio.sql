-- All content starts as owner-only. Draft numbers point to immutable snapshots.
INSERT INTO permissions VALUES('content.review');
INSERT INTO role_permissions VALUES('admin','content.review'),('super_admin','content.review');
CREATE TABLE taxonomy(
 id INTEGER PRIMARY KEY, parent INTEGER REFERENCES taxonomy, depth INTEGER NOT NULL CHECK(depth BETWEEN 0 AND 3),
 name TEXT NOT NULL COLLATE NOCASE, retired INTEGER NOT NULL DEFAULT 0 CHECK(retired IN (0,1))
);
CREATE UNIQUE INDEX taxonomy_path ON taxonomy(ifnull(parent,0),name);
INSERT INTO taxonomy(depth,name) VALUES (0,'Computer Science'),(0,'Programming'),(0,'Data Science'),(0,'AI'),(0,'Mathematics'),(0,'Statistics'),(0,'Science'),(0,'English'),(0,'General Knowledge'),(0,'Aptitude'),(0,'Reasoning'),(0,'History'),(0,'Geography'),(0,'SSC'),(0,'Banking'),(0,'Railway'),(0,'UPSC'),(0,'GATE'),(0,'CTET'),(0,'STET'),(0,'CUET'),(0,'Placement Preparation');
INSERT INTO taxonomy(parent,depth,name) VALUES(5,1,'Algebra'),(1,1,'Algorithms'),(7,1,'Physics'),(8,1,'Grammar');
INSERT INTO taxonomy(parent,depth,name) SELECT id,2,'Equations' FROM taxonomy WHERE name='Algebra';
INSERT INTO taxonomy(parent,depth,name) SELECT id,3,'Linear equations' FROM taxonomy WHERE name='Equations';
CREATE TABLE works(
 id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users,kind TEXT NOT NULL CHECK(kind IN ('question','quiz')),
 version INTEGER NOT NULL DEFAULT 1,doc TEXT NOT NULL CHECK(json_valid(doc)),
 fingerprint TEXT, archived INTEGER NOT NULL DEFAULT 0,deleted INTEGER NOT NULL DEFAULT 0,
 updated INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE UNIQUE INDEX bank_duplicates ON works(owner,fingerprint) WHERE deleted=0;
CREATE INDEX owner_list ON works(owner,kind,deleted,archived,updated);
CREATE TABLE revisions(work TEXT REFERENCES works,version INTEGER,doc TEXT NOT NULL,created INTEGER DEFAULT(unixepoch()),PRIMARY KEY(work,version));
CREATE TRIGGER initial_revision AFTER INSERT ON works BEGIN
 INSERT INTO revisions(work,version,doc) VALUES(NEW.id,NEW.version,NEW.doc);
END;
CREATE TRIGGER next_revision AFTER UPDATE OF version ON works BEGIN
 INSERT INTO revisions(work,version,doc) VALUES(NEW.id,NEW.version,NEW.doc);
END;
CREATE TABLE releases(
 id TEXT PRIMARY KEY,work TEXT NOT NULL,version INTEGER NOT NULL,
 access TEXT NOT NULL CHECK(access IN ('private','unlisted','public')),
 digest TEXT UNIQUE, state TEXT NOT NULL CHECK(state IN ('pending','live','returned','withdrawn')),
 reviewer TEXT REFERENCES users,reason TEXT,created INTEGER DEFAULT(unixepoch()),
 FOREIGN KEY(work,version) REFERENCES revisions(work,version)
);
CREATE UNIQUE INDEX current_release ON releases(work) WHERE state IN ('pending','live');
CREATE INDEX public_list ON releases(access,state,created);
CREATE TRIGGER replace_release BEFORE INSERT ON releases BEGIN
 UPDATE releases SET state='withdrawn',digest=NULL WHERE work=NEW.work AND state IN ('pending','live');
END;
CREATE TRIGGER retire_release AFTER UPDATE OF archived,deleted ON works WHEN NEW.archived=1 OR NEW.deleted=1 BEGIN
 UPDATE releases SET state='withdrawn',digest=NULL WHERE work=NEW.id AND state IN ('pending','live');
END;
CREATE TABLE reports(id TEXT PRIMARY KEY,release TEXT NOT NULL REFERENCES releases,actor TEXT NOT NULL REFERENCES users,
 item INTEGER NOT NULL,reason TEXT NOT NULL,created INTEGER DEFAULT(unixepoch()),resolution TEXT,reviewer TEXT REFERENCES users,UNIQUE(release,actor,item));
CREATE INDEX report_queue ON reports(release,resolution);
CREATE TRIGGER review_log AFTER UPDATE OF reviewer ON releases WHEN NEW.reviewer IS NOT NULL BEGIN
 INSERT INTO audit(actor,target,action,detail) SELECT NEW.reviewer,owner,'content_'||NEW.state,NEW.id||' '||NEW.reason FROM works WHERE id=NEW.work;
END;
CREATE TRIGGER report_log AFTER UPDATE OF resolution ON reports BEGIN
 INSERT INTO audit(actor,target,action,detail) VALUES(NEW.reviewer,NEW.actor,'report_closed',NEW.id||' '||NEW.resolution);
END;
