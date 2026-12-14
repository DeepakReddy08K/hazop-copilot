import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const dbPath = process.env.DB_PATH || './data/hazop.db';
const resolvedDbPath = path.resolve(process.cwd(), dbPath);
const dbDir = path.dirname(resolvedDbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new DatabaseSync(resolvedDbPath);

// Enforce relational integrity and cascade deletes
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS studies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    facility_name TEXT NOT NULL,
    date TEXT NOT NULL,
    team_members TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS nodes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    study_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    equipment_type TEXT NOT NULL,
    design_intent TEXT NOT NULL,
    operating_conditions TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    FOREIGN KEY (study_id) REFERENCES studies(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS deviations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    node_id INTEGER NOT NULL,
    parameter TEXT NOT NULL,
    guide_word TEXT NOT NULL,
    description TEXT NOT NULL,
    causes TEXT DEFAULT '[]',
    consequences TEXT DEFAULT '[]',
    safeguards TEXT DEFAULT '[]',
    recommendations TEXT DEFAULT '[]',
    severity INTEGER,
    likelihood INTEGER,
    risk_score INTEGER,
    risk_level TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (node_id) REFERENCES nodes(id) ON DELETE CASCADE
  );
`);

export default db;