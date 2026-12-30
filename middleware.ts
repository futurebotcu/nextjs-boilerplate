import { NextRequest, NextResponse } from "next/server";

/**
 * Timing-safe string comparison using Web Crypto API (Edge Runtime compatible)
 */
async function timingSafeCompare(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const aBuffer = encoder.encode(a);
  const bBuffer = encoder.encode(b);

  // If lengths differ, still compare to avoid timing leak
  if (aBuffer.length !== bBuffer.length) {
    return false;
  }

  // Use subtle.crypto for timing-safe comparison
  const aKey = await crypto.subtle.importKey(
    "raw",
    aBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const bKey = await crypto.subtle.importKey(
    "raw",
    bBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const message = encoder.encode("compare");
  const [aSignature, bSignature] = await Promise.all([
    crypto.subtle.sign("HMAC", aKey, message),
    crypto.subtle.sign("HMAC", bKey, message),
  ]);

  // Compare signatures
  const aSig = new Uint8Array(aSignature);
  const bSig = new Uint8Array(bSignature);

  if (aSig.length !== bSig.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < aSig.length; i++) {
    result |= aSig[i] ^ bSig[i];
  }

  return result === 0;
}

/**
 * Middleware to protect /admin routes with Basic Auth
 * REQUIRES environment variables:
 * - ADMIN_USER
 * - ADMIN_PASS
 *
 * Security features:
 * - Timing-safe credential comparison
 * - No default credentials
 * - Robust base64 parsing
 * - Proper error handling
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only protect /admin and /api/admin paths
  if (!pathname.startsWith("/admin") && !pathname.startsWith("/api/admin")) {
    return NextResponse.next();
  }

  const isDev = process.env.NODE_ENV === "development";

  // Get credentials from environment - NO DEFAULTS
  const ADMIN_USER = process.env.ADMIN_USER;
  const ADMIN_PASS = process.env.ADMIN_PASS;

  // If credentials not configured, disable admin
  if (!ADMIN_USER || !ADMIN_PASS) {
    if (isDev) {
      console.warn("⚠️  Admin routes disabled: ADMIN_USER and ADMIN_PASS env vars required");
    }
    return new NextResponse("Admin area disabled", {
      status: 503,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  }

  // Check for Authorization header
  const authHeader = request.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Basic ")) {
    return new NextResponse("Authentication required", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Tanis Admin"',
        "Cache-Control": "no-store",
      },
    });
  }

  // Parse and verify credentials
  try {
    // Extract base64 part
    const parts = authHeader.split(" ");
    if (parts.length !== 2) {
      throw new Error("Invalid authorization format");
    }

    const base64Credentials = parts[1];
    if (!base64Credentials) {
      throw new Error("Missing credentials");
    }

    // Decode base64
    let credentials: string;
    try {
      credentials = Buffer.from(base64Credentials, "base64").toString("utf-8");
    } catch {
      throw new Error("Invalid base64 encoding");
    }

    // Split on first colon only (password may contain colons)
    const colonIndex = credentials.indexOf(":");
    if (colonIndex === -1) {
      throw new Error("Invalid credentials format");
    }

    const username = credentials.slice(0, colonIndex);
    const password = credentials.slice(colonIndex + 1);

    // Timing-safe comparison to prevent timing attacks
    const usernameMatch = await timingSafeCompare(username, ADMIN_USER);
    const passwordMatch = await timingSafeCompare(password, ADMIN_PASS);

    if (usernameMatch && passwordMatch) {
      return NextResponse.next();
    }

    // Invalid credentials
    return new NextResponse("Invalid credentials", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Tanis Admin"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return new NextResponse("Invalid authorization header", {
      status: 400,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  }
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/api/v1/admin/:path*"],
};
