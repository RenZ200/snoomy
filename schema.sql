PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS sessions (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 token_hash TEXT NOT NULL UNIQUE, user_name TEXT NOT NULL,
 expires BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS login_attempts (
 user_name TEXT PRIMARY KEY, count INTEGER NOT NULL, expires BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS schedules (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 owner TEXT NOT NULL CHECK(owner IN ('Moreno','Cahya')),
 day INTEGER NOT NULL CHECK(day BETWEEN 1 AND 7),
 start TEXT NOT NULL, end TEXT NOT NULL CHECK(end > start),
 course TEXT NOT NULL, lecturer TEXT NOT NULL DEFAULT '', room TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS tasks (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 title TEXT NOT NULL, deadline TEXT NOT NULL,
 assignee TEXT NOT NULL CHECK(assignee IN ('Moreno','Cahya','Berdua')),
 priority TEXT NOT NULL CHECK(priority IN ('Rendah','Sedang','Tinggi')),
 done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1))
);

CREATE TABLE IF NOT EXISTS budget_records (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 kind TEXT NOT NULL CHECK(kind IN ('transaction','limit','reminder','goal')),
 data TEXT NOT NULL,
 created_by TEXT NOT NULL CHECK(created_by IN ('Moreno','Cahya'))
);

CREATE TABLE IF NOT EXISTS google_connections (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_name TEXT NOT NULL UNIQUE, tokens TEXT NOT NULL, calendar_id TEXT NOT NULL DEFAULT '', last_synced BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS google_states (
 id INTEGER PRIMARY KEY AUTOINCREMENT, state_hash TEXT NOT NULL UNIQUE, browser_hash TEXT NOT NULL, session_hash TEXT NOT NULL, user_name TEXT NOT NULL, verifier TEXT NOT NULL, expires BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS google_maps (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_name TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('schedule','task')), local_id INTEGER NOT NULL, event_id TEXT NOT NULL, baseline TEXT NOT NULL, UNIQUE(user_name,kind,local_id), UNIQUE(user_name,event_id)
);
-- Google events Snoomy changed to follow SIAP's dated calendar (see google-meetings.js).
CREATE TABLE IF NOT EXISTS google_overlay (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_name TEXT NOT NULL, event_id TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('extra','cancel')), date TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, UNIQUE(user_name,event_id)
);
CREATE TABLE IF NOT EXISTS google_lock (id INTEGER PRIMARY KEY, owner TEXT NOT NULL DEFAULT '', expires BIGINT NOT NULL DEFAULT 0);
INSERT INTO google_lock(id) VALUES(1) ON CONFLICT(id) DO NOTHING;

CREATE TABLE IF NOT EXISTS gallery (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '', mime TEXT NOT NULL, size INTEGER NOT NULL CHECK(size>0), created TEXT NOT NULL, data TEXT NOT NULL, upload_key TEXT NOT NULL UNIQUE, hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS gallery_quota (id INTEGER PRIMARY KEY, used BIGINT NOT NULL DEFAULT 0 CHECK(used>=0));
INSERT INTO gallery_quota(id) VALUES(1) ON CONFLICT(id) DO NOTHING;

CREATE TABLE IF NOT EXISTS card_game (id INTEGER PRIMARY KEY, state TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL DEFAULT 0);
INSERT INTO card_game(id) VALUES(1) ON CONFLICT(id) DO NOTHING;
CREATE TABLE IF NOT EXISTS board_games (name TEXT PRIMARY KEY, state TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL DEFAULT 0);
INSERT INTO board_games(name) VALUES('ludo'),('four'),('snakes'),('sketch'),('quiz'),('talk') ON CONFLICT(name) DO NOTHING;
CREATE TABLE IF NOT EXISTS real_days (day TEXT PRIMARY KEY, moment BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS real_fired (day TEXT PRIMARY KEY, at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS push_keys (id INTEGER PRIMARY KEY, public_key TEXT NOT NULL, private_key TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS push_subscriptions (endpoint TEXT PRIMARY KEY, user_name TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS chat_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, sender TEXT NOT NULL, body TEXT NOT NULL, created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS chat_readers (user_name TEXT PRIMARY KEY, read_upto BIGINT NOT NULL DEFAULT 0, seen BIGINT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS real_posts (
 id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, user_name TEXT NOT NULL, posted BIGINT NOT NULL, late BIGINT NOT NULL, caption TEXT NOT NULL DEFAULT '', main TEXT, inset TEXT, thumb TEXT NOT NULL, reactions TEXT NOT NULL DEFAULT '{}', UNIQUE(day,user_name)
);

CREATE TABLE IF NOT EXISTS watch_party (id INTEGER PRIMARY KEY, state TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL DEFAULT 0);
INSERT INTO watch_party(id) VALUES(1) ON CONFLICT(id) DO NOTHING;
CREATE TABLE IF NOT EXISTS watch_presence (user_name TEXT PRIMARY KEY, seen BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS music_tracks (
 id INTEGER PRIMARY KEY AUTOINCREMENT, video_id TEXT NOT NULL UNIQUE, title TEXT NOT NULL, added_by TEXT NOT NULL, created BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_nudges (user_name TEXT PRIMARY KEY, at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS surprise_items (position INTEGER PRIMARY KEY, meta TEXT NOT NULL, photo TEXT NOT NULL DEFAULT '');
-- Marks schedules imported from SIAP/Gentayu; manual schedules have no row here.
CREATE TABLE IF NOT EXISTS schedule_sources (
 id INTEGER PRIMARY KEY AUTOINCREMENT, schedule_id INTEGER NOT NULL UNIQUE, owner TEXT NOT NULL CHECK(owner IN ('Moreno','Cahya')), source TEXT NOT NULL, external_id TEXT NOT NULL, imported BIGINT NOT NULL DEFAULT 0, UNIQUE(owner,source,external_id)
);
-- Personal sync tokens for the Snoomy x SIAP browser extension (hash only).
CREATE TABLE IF NOT EXISTS sync_tokens (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_name TEXT NOT NULL UNIQUE CHECK(user_name IN ('Moreno','Cahya')), token_hash TEXT NOT NULL UNIQUE, created BIGINT NOT NULL, last_used BIGINT NOT NULL DEFAULT 0, last_result TEXT NOT NULL DEFAULT ''
);
-- Dated SIAP meetings (moved, extra and cancelled classes), replaced on every extension sync.
CREATE TABLE IF NOT EXISTS schedule_meetings (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL CHECK(owner IN ('Moreno','Cahya')), external_id TEXT NOT NULL, date TEXT NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL, course TEXT NOT NULL, room TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL DEFAULT '', UNIQUE(owner,external_id)
);
CREATE INDEX IF NOT EXISTS schedule_meetings_date ON schedule_meetings(date);
-- Road to PIMNAS: dated milestones on their own calendar tab (see roadmap.js).
CREATE TABLE IF NOT EXISTS roadmap_items (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL CHECK(owner IN ('Moreno','Cahya')), title TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', confirmed INTEGER NOT NULL DEFAULT 0 CHECK(confirmed IN (0,1)), done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1))
);
CREATE INDEX IF NOT EXISTS roadmap_items_date ON roadmap_items(date);
