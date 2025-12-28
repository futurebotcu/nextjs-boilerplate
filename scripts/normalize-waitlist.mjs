#!/usr/bin/env node

/**
 * Normalize existing waitlist.jsonl entries
 * - Adds missing ip and userAgent fields (empty string)
 * - Ensures ip/userAgent are strings
 * - Normalizes email (lowercase + trim)
 * - Normalizes mode/timestamp (string + trim)
 * - Skips broken JSON lines
 * - Uses atomic write (temp file -> rename)
 *
 * Usage: node scripts/normalize-waitlist.mjs
 */

import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WAITLIST_FILE = path.join(__dirname, "..", "data", "waitlist.jsonl");
const TEMP_FILE = WAITLIST_FILE + ".tmp";

/**
 * Safely normalize a value to string and trim
 */
function safeString(value, defaultValue = "") {
  if (value === null || value === undefined) {
    return defaultValue;
  }
  return String(value).trim();
}

/**
 * Normalize a single entry
 */
function normalizeEntry(entry) {
  let changed = false;
  const normalized = { ...entry };

  // Normalize email (lowercase + trim)
  if (normalized.email && typeof normalized.email === "string") {
    const orig = normalized.email;
    normalized.email = normalized.email.toLowerCase().trim();
    if (normalized.email !== orig) changed = true;
  }

  // Normalize mode (string + trim)
  if (normalized.mode !== undefined) {
    const orig = normalized.mode;
    normalized.mode = safeString(normalized.mode);
    if (normalized.mode !== orig) changed = true;
  }

  // Normalize timestamp (string + trim)
  if (normalized.timestamp !== undefined) {
    const orig = normalized.timestamp;
    normalized.timestamp = safeString(normalized.timestamp);
    if (normalized.timestamp !== orig) changed = true;
  }

  // Normalize IP
  if (!normalized.ip) {
    normalized.ip = "";
    changed = true;
  } else if (typeof normalized.ip !== "string") {
    normalized.ip = String(normalized.ip);
    changed = true;
  }

  // Normalize userAgent
  if (!normalized.userAgent) {
    normalized.userAgent = "";
    changed = true;
  } else if (typeof normalized.userAgent !== "string") {
    normalized.userAgent = String(normalized.userAgent);
    changed = true;
  }

  return { normalized, changed };
}

async function normalizeWaitlist() {
  console.log("🔄 Normalizing waitlist.jsonl...\n");

  try {
    // Read file
    let fileContent;
    try {
      fileContent = await fs.readFile(WAITLIST_FILE, "utf8");
    } catch (err) {
      if (err.code === "ENOENT") {
        console.error("❌ Error: waitlist.jsonl not found");
        console.error(`   Expected path: ${WAITLIST_FILE}`);
        process.exit(1);
      }
      throw err;
    }

    const lines = fileContent.split("\n");
    console.log(`📊 Total lines read: ${lines.length}`);

    const normalized = [];
    let skippedCount = 0;
    let keptCount = 0;
    let changedCount = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Skip empty lines
      if (!line) {
        continue;
      }

      try {
        const entry = JSON.parse(line);
        const { normalized: normalizedEntry, changed } = normalizeEntry(entry);

        normalized.push(JSON.stringify(normalizedEntry));
        keptCount++;

        if (changed) {
          changedCount++;
        }
      } catch (err) {
        skippedCount++;
        console.warn(`⚠️  Line ${i + 1}: Skipped (invalid JSON) - ${err.message}`);
      }
    }

    // Atomic write: write to temp file first
    const newContent = normalized.join("\n") + "\n";
    await fs.writeFile(TEMP_FILE, newContent, "utf8");

    // Rename temp file to original (atomic on most systems)
    await fs.rename(TEMP_FILE, WAITLIST_FILE);

    console.log(`\n✅ Normalization complete!`);
    console.log(`   - Total lines read: ${lines.length}`);
    console.log(`   - Entries kept: ${keptCount}`);
    console.log(`   - Entries changed: ${changedCount}`);
    console.log(`   - Bad JSON lines skipped: ${skippedCount}`);
    console.log(`   - Written to: ${WAITLIST_FILE}`);
  } catch (err) {
    console.error("❌ Fatal error:", err.message);

    // Clean up temp file if it exists
    try {
      await fs.unlink(TEMP_FILE);
    } catch {
      // Ignore cleanup errors
    }

    process.exit(1);
  }
}

normalizeWaitlist().catch((err) => {
  console.error("❌ Fatal error:", err.message);
  console.error(err.stack);
  process.exit(1);
});
