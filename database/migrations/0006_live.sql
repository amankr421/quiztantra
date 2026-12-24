CREATE TABLE live_rooms(
 id TEXT PRIMARY KEY, host TEXT NOT NULL REFERENCES users(id),
 release TEXT NOT NULL REFERENCES releases(id), code_hash TEXT UNIQUE,
 password TEXT, guests INTEGER NOT NULL, created INTEGER NOT NULL,
 phase TEXT NOT NULL DEFAULT 'lobby', seq INTEGER NOT NULL DEFAULT 0,
 wake INTEGER NOT NULL, published INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX live_pilot ON live_rooms((1)) WHERE phase IN ('lobby','running','paused','closing');
CREATE INDEX live_host ON live_rooms(host,created);
CREATE TABLE live_seats(
 id TEXT PRIMARY KEY, room TEXT NOT NULL REFERENCES live_rooms(id),
 account TEXT REFERENCES users(id), guest TEXT, name TEXT NOT NULL, created INTEGER NOT NULL,
 admitted INTEGER NOT NULL DEFAULT 0, removed TEXT, responses TEXT, summary TEXT, fingerprint TEXT,
 CHECK((account IS NULL)<>(guest IS NULL)), UNIQUE(room,account), UNIQUE(room,guest)
);
CREATE INDEX live_person ON live_seats(account,created);
CREATE INDEX live_roster ON live_seats(room,admitted);
