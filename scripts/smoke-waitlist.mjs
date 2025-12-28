#!/usr/bin/env node

/**
 * Smoke test for waitlist API
 * Tests basic functionality of the waitlist system
 *
 * Prerequisites:
 * - Local server running (npm run dev or npm start)
 * - ADMIN_USER and ADMIN_PASS env vars set
 *
 * Usage: node scripts/smoke-waitlist.mjs
 */

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASS = process.env.ADMIN_PASS || "demo123";

/**
 * Generate random email for testing
 */
function randomEmail() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  return `test-${timestamp}-${random}@example.com`;
}

/**
 * Test POST /api/waitlist - Add new entry
 */
async function testAddEntry(email) {
  console.log("\n1️⃣  Testing POST /api/waitlist...");

  const response = await fetch(`${BASE_URL}/api/waitlist`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      mode: "dating",
    }),
  });

  const data = await response.json();

  if (response.status !== 200) {
    throw new Error(`Expected 200, got ${response.status}: ${JSON.stringify(data)}`);
  }

  if (!data.ok) {
    throw new Error(`Expected ok: true, got ${JSON.stringify(data)}`);
  }

  if (data.duplicate !== false) {
    throw new Error(`Expected duplicate: false on first insert, got ${data.duplicate}`);
  }

  console.log("   ✅ Successfully added new entry");
  console.log(`   Email: ${email}`);
  return data;
}

/**
 * Test duplicate detection
 */
async function testDuplicateDetection(email) {
  console.log("\n2️⃣  Testing duplicate detection...");

  const response = await fetch(`${BASE_URL}/api/waitlist`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      mode: "dating",
    }),
  });

  const data = await response.json();

  if (response.status !== 200) {
    throw new Error(`Expected 200, got ${response.status}: ${JSON.stringify(data)}`);
  }

  if (!data.ok) {
    throw new Error(`Expected ok: true, got ${JSON.stringify(data)}`);
  }

  if (data.duplicate !== true) {
    throw new Error(`Expected duplicate: true on second insert, got ${data.duplicate}`);
  }

  console.log("   ✅ Duplicate detection working");
  return data;
}

/**
 * Test CSV export with Basic Auth
 */
async function testCsvExport(email) {
  console.log("\n3️⃣  Testing GET /api/admin/waitlist/csv...");

  const auth = Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString("base64");

  const response = await fetch(`${BASE_URL}/api/admin/waitlist/csv`, {
    headers: {
      Authorization: `Basic ${auth}`,
    },
  });

  if (response.status !== 200) {
    throw new Error(`Expected 200, got ${response.status}`);
  }

  const contentType = response.headers.get("content-type");
  if (!contentType || !contentType.includes("text/csv")) {
    throw new Error(`Expected text/csv, got ${contentType}`);
  }

  const csv = await response.text();

  // Check for UTF-8 BOM
  if (!csv.startsWith("\uFEFF")) {
    console.warn("   ⚠️  Warning: CSV missing UTF-8 BOM");
  }

  // Check if our test email is in the CSV
  if (!csv.includes(email)) {
    throw new Error(`Test email ${email} not found in CSV export`);
  }

  const lines = csv.split("\n").filter((line) => line.trim());
  console.log("   ✅ CSV export successful");
  console.log(`   Rows: ${lines.length - 1} (excluding header)`);
  console.log(`   Found test email: ${email}`);

  return csv;
}

/**
 * Test CSV export without auth (should fail)
 */
async function testCsvAuthRequired() {
  console.log("\n4️⃣  Testing CSV export auth requirement...");

  const response = await fetch(`${BASE_URL}/api/admin/waitlist/csv`);

  if (response.status !== 401) {
    throw new Error(`Expected 401 Unauthorized, got ${response.status}`);
  }

  const wwwAuth = response.headers.get("www-authenticate");
  if (!wwwAuth || !wwwAuth.includes("Basic")) {
    throw new Error(`Expected WWW-Authenticate: Basic header, got ${wwwAuth}`);
  }

  console.log("   ✅ Auth required for CSV export");
  return true;
}

/**
 * Main test runner
 */
async function runTests() {
  console.log("🧪 Starting waitlist smoke tests...");
  console.log(`   Base URL: ${BASE_URL}`);
  console.log(`   Admin User: ${ADMIN_USER}`);

  try {
    // Generate test email
    const testEmail = randomEmail();

    // Run tests
    await testAddEntry(testEmail);
    await testDuplicateDetection(testEmail);
    await testCsvAuthRequired();
    await testCsvExport(testEmail);

    console.log("\n✅ All tests passed!");
    console.log("\n💡 Cleanup: Test entry left in database for verification");
    console.log(`   Email: ${testEmail}`);

    process.exit(0);
  } catch (error) {
    console.error("\n❌ Test failed:");
    console.error(`   ${error.message}`);
    process.exit(1);
  }
}

// Run tests
runTests().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
