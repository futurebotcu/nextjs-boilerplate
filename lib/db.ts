import Database from "better-sqlite3";
import path from "path";

/**
 * Get database path from environment or use default
 * This allows configuring the DB location for serverless/prod environments
 */
function getDbPath(): string {
  if (process.env.WAITLIST_DB_PATH) {
    return process.env.WAITLIST_DB_PATH;
  }
  return path.join(process.cwd(), "data", "waitlist.db");
}

let db: Database.Database | null = null;

/**
 * Get or create database instance (singleton)
 */
export function getDb(): Database.Database {
  if (!db) {
    const DB_PATH = getDbPath();

    // Ensure data directory exists
    const fs = require("fs");
    const dataDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    db = new Database(DB_PATH);

    // Initialize schema (safe for concurrent calls)
    initSchema(db);
  }

  return db;
}

/**
 * Initialize database schema
 * Uses IF NOT EXISTS to handle concurrent initialization safely
 */
function initSchema(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS waitlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      mode TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      ip TEXT NOT NULL DEFAULT '',
      userAgent TEXT NOT NULL DEFAULT '',
      UNIQUE(email, mode)
    );

    CREATE INDEX IF NOT EXISTS idx_waitlist_email ON waitlist(email);
    CREATE INDEX IF NOT EXISTS idx_waitlist_mode ON waitlist(mode);
    CREATE INDEX IF NOT EXISTS idx_waitlist_timestamp ON waitlist(timestamp DESC);
  `);
}

export interface WaitlistEntry {
  id?: number;
  email: string;
  mode: "dating" | "bff" | "social";
  timestamp: string;
  ip: string;
  userAgent: string;
}

/**
 * Insert a new waitlist entry
 * Returns { success: true, duplicate: false } on insert
 * Returns { success: true, duplicate: true } if already exists
 */
export function insertWaitlistEntry(entry: Omit<WaitlistEntry, "id">): {
  success: boolean;
  duplicate: boolean;
} {
  const database = getDb();

  try {
    const stmt = database.prepare(`
      INSERT INTO waitlist (email, mode, timestamp, ip, userAgent)
      VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(entry.email, entry.mode, entry.timestamp, entry.ip, entry.userAgent);

    return { success: true, duplicate: false };
  } catch (err: any) {
    // SQLite unique constraint error code
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE" || err.message.includes("UNIQUE constraint")) {
      return { success: true, duplicate: true };
    }
    throw err;
  }
}

/**
 * Get all waitlist entries
 */
export function getAllWaitlistEntries(): WaitlistEntry[] {
  const database = getDb();

  const stmt = database.prepare(`
    SELECT id, email, mode, timestamp, ip, userAgent
    FROM waitlist
    ORDER BY timestamp DESC
  `);

  return stmt.all() as WaitlistEntry[];
}

/**
 * Get waitlist entries count
 */
export function getWaitlistCount(): number {
  const database = getDb();

  const stmt = database.prepare("SELECT COUNT(*) as count FROM waitlist");
  const result = stmt.get() as { count: number };

  return result.count;
}

/**
 * Check if entry exists
 */
export function entryExists(email: string, mode: string): boolean {
  const database = getDb();

  const stmt = database.prepare(`
    SELECT 1 FROM waitlist WHERE email = ? AND mode = ? LIMIT 1
  `);

  const result = stmt.get(email, mode);
  return !!result;
}

/**
 * Close database connection (for graceful shutdown)
 */
export function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}
