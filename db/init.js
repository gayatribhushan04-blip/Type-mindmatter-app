import { createClient } from '@libsql/client';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_DIR = process.env.DB_DIR || path.join(__dirname, '..', 'data');
const DB_PATH = process.env.DB_PATH || path.join(DB_DIR, 'mindmatter.db');

fs.mkdirSync(DB_DIR, { recursive: true });

export function getDb() {
  return createClient({ url: 'file:' + DB_PATH });
}

export async function initDb() {
  const db = getDb();
  const tables = [
    `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, sport TEXT DEFAULT '', level TEXT DEFAULT 'Amateur', created_at TEXT DEFAULT (datetime('now')), last_login TEXT)`,
    `CREATE TABLE IF NOT EXISTS goals (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT NOT NULL, category TEXT NOT NULL, progress INTEGER DEFAULT 0, target_days INTEGER DEFAULT 30, priority TEXT DEFAULT 'Medium', why TEXT DEFAULT '', done_today INTEGER DEFAULT 0, completed INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS streaks (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, date TEXT NOT NULL, completed INTEGER DEFAULT 1, UNIQUE(user_id, date))`,
    `CREATE TABLE IF NOT EXISTS checkins (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, date TEXT NOT NULL, focus INTEGER, motivation INTEGER, recovery INTEGER, confidence INTEGER, stress INTEGER, sleep INTEGER, notes TEXT DEFAULT '', ai_insight TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')), UNIQUE(user_id, date))`,
    `CREATE TABLE IF NOT EXISTS journal_entries (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, entry_type TEXT NOT NULL, mood TEXT NOT NULL, what_happened TEXT NOT NULL, what_learned TEXT DEFAULT '', intention TEXT DEFAULT '', tags TEXT DEFAULT '[]', ai_insight TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS chat_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')))`
  ];
  for (const sql of tables) {
    await db.execute(sql);
  }
  console.log('Database initialised at', DB_PATH);
}
