-- No backfill. Existing examinations have no monitoring policy.
CREATE TABLE integrity_reviews(
 attempt TEXT REFERENCES attempts(id),
 seat TEXT REFERENCES live_seats(id),
 reason TEXT NOT NULL CHECK(reason IN ('Interruption','Accessibility','Browser issue','Other')),
 requested INTEGER NOT NULL,
 decision TEXT CHECK(decision IN ('Dismissed','Reviewed')),
 resolved INTEGER,
 CHECK((attempt IS NULL)<>(seat IS NULL)),
 UNIQUE(attempt), UNIQUE(seat)
);
