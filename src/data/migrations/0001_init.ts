// SPEC §5.3 schema. APPEND-ONLY: never edit this file after it is merged; add 0002_… instead.
import type { Migration } from './types';

const migration: Migration = {
  version: 1,
  name: 'init',
  statements: [
    `CREATE TABLE events (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      place_name TEXT,
      lat REAL, lng REAL, accuracy_m REAL,
      started_at INTEGER NOT NULL,
      ended_at INTEGER,
      auto_end_at INTEGER NOT NULL,
      notes TEXT,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    )`,
    `CREATE UNIQUE INDEX one_active_event ON events((1)) WHERE ended_at IS NULL`,
    `CREATE TABLE people (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE,
      pending_url TEXT,
      display_name TEXT NOT NULL DEFAULT '',
      company TEXT, position TEXT,
      notes TEXT,
      connection_status TEXT NOT NULL DEFAULT 'unknown'
        CHECK (connection_status IN ('unknown','connected')),
      connected_on TEXT,
      search_text TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE encounters (
      id TEXT PRIMARY KEY,
      person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
      event_id TEXT REFERENCES events(id) ON DELETE SET NULL,
      met_at INTEGER NOT NULL,
      lat REAL, lng REAL, accuracy_m REAL,
      source TEXT NOT NULL CHECK (source IN ('qr','paste','manual','share','suggestion')),
      note TEXT,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    )`,
    `CREATE INDEX encounters_event ON encounters(event_id)`,
    `CREATE INDEX encounters_person ON encounters(person_id, met_at DESC)`,
    `CREATE TABLE person_tags (
      person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
      tag TEXT NOT NULL,
      PRIMARY KEY (person_id, tag)
    )`,
    `CREATE TABLE imported_connections (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL CHECK (source IN ('csv','dma')),
      dedupe_key TEXT NOT NULL UNIQUE,
      slug TEXT,
      first_name TEXT NOT NULL, last_name TEXT NOT NULL,
      company TEXT, position TEXT,
      connected_on TEXT,
      person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
      imported_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE dismissed_suggestions (key TEXT PRIMARY KEY, dismissed_at INTEGER NOT NULL)`,
    `CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
    // The runner creates schema_migrations before any migration runs (it has to record them),
    // so this is IF NOT EXISTS. Same columns as §5.3.
    `CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL)`,
  ],
};

export default migration;
