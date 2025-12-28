#!/usr/bin/env node

/**
 * Migrate waitlist.jsonl to waitlist.db (SQLite)
 * - Reads existing JSONL file
 * - Creates SQLite database with schema
 * - Inserts all entries
 * - Handles duplicates gracefully
 *
 * Usage: node scripts/migrate-waitlist-to-sqlite.mjs
 */

import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JSONL_FILE = path.join(__dirname, "..", "data", "waitlist.jsonl");

/**
 * Get database path from environment or use default
 * Matches lib/db.ts getDbPath() logic
 */
function getDbPath() {
  if (process.env.WAITLIST_DB_PATH) {
    return process.env.WAITLIST_DB_PATH;
  }
  return path.join(__dirname, "..", "data", "waitlist.db");
}

const DB_FILE = getDbPath();

async function migrate() {
  console.log("🔄 Migrating waitlist.jsonl to SQLite...\n");

  // Check if JSONL file exists
  let jsonlExists = false;
  try {
    await fs.access(JSONL_FILE);
    jsonlExists = true;
  } catch {
    console.log("⚠️  No waitlist.jsonl found - nothing to migrate");
    console.log("   Creating empty database...");
  }

  // Initialize SQLite database
  const db = new Database(DB_FILE);

  // Create schema
  db.exec(`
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

  console.log("✅ Database schema created");

  if (!jsonlExists) {
    db.close();
    console.log("\n✅ Migration complete (empty database)");
    return;
  }

  // Read JSONL file
  const fileContent = await fs.readFile(JSONL_FILE, "utf8");
  const lines = fileContent.split("\n").filter((line) => line.trim());

  console.log(`📊 Found ${lines.length} lines in JSONL file\n`);

  let inserted = 0;
  let duplicates = 0;
  let skipped = 0;

  const insertStmt = db.prepare(`
    INSERT INTO waitlist (email, mode, timestamp, ip, userAgent)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (let i = 0; i < lines.length; i++) {
    try {
      const entry = JSON.parse(lines[i]);

      // Validate required fields
      if (!entry.email || !entry.mode || !entry.timestamp) {
        console.warn(`⚠️  Line ${i + 1}: Missing required fields - skipped`);
        skipped++;
        continue;
      }

      try {
        insertStmt.run(
          entry.email,
          entry.mode,
          entry.timestamp,
          entry.ip || "",
          entry.userAgent || ""
        );
        inserted++;
      } catch (err) {
        // Handle unique constraint violations
        if (err.code === "SQLITE_CONSTRAINT_UNIQUE" || err.message.includes("UNIQUE")) {
          duplicates++;
        } else {
          throw err;
        }
      }
    } catch (err) {
      console.warn(`⚠️  Line ${i + 1}: Invalid JSON - skipped`);
      console.warn(`   Error: ${err.message}`);
      skipped++;
    }
  }

  db.close();

  console.log("\n✅ Migration complete!");
  console.log(`   - Total lines: ${lines.length}`);
  console.log(`   - Inserted: ${inserted}`);
  console.log(`   - Duplicates skipped: ${duplicates}`);
  console.log(`   - Invalid entries skipped: ${skipped}`);
  console.log(`\n📁 Database file: ${DB_FILE}`);
}

migrate().catch((err) => {
  console.error("❌ Fatal error:", err.message);
  console.error(err.stack);
  process.exit(1);
});
