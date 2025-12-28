import { NextRequest, NextResponse } from "next/server";

/**
 * Middleware to protect /admin routes with Basic Auth
 * Credentials from environment variables:
 * - ADMIN_USER
 * - ADMIN_PASS
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only protect /admin and /api/admin paths
  if (!pathname.startsWith("/admin") && !pathname.startsWith("/api/admin")) {
    return NextResponse.next();
  }

  // Get credentials from environment
  const ADMIN_USER = process.env.ADMIN_USER || "admin";
  const ADMIN_PASS = process.env.ADMIN_PASS || "demo123";

  // Check for Authorization header
  const authHeader = request.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Basic ")) {
    return new NextResponse("Authentication required", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Admin Area"',
      },
    });
  }

  // Decode and verify credentials
  try {
    const base64Credentials = authHeader.split(" ")[1];
    const credentials = Buffer.from(base64Credentials, "base64").toString("utf-8");
    const [username, password] = credentials.split(":");

    if (username === ADMIN_USER && password === ADMIN_PASS) {
      return NextResponse.next();
    }

    // Invalid credentials
    return new NextResponse("Invalid credentials", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Admin Area"',
      },
    });
  } catch (error) {
    return new NextResponse("Invalid authorization header", {
      status: 400,
    });
  }
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
