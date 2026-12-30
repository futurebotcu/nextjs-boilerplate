import { NextRequest, NextResponse } from "next/server";
import { getUserByEmail } from "@/lib/db";
import { verifyPassword, generateTokenPair } from "@/lib/auth";
import { validateLoginInput, parseJsonBody } from "@/lib/validation";
import { getWaitlistPosition } from "@/lib/gender-balance";

// Rate limiting
const rateLimits = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 10; // 10 requests
const RATE_WINDOW = 15 * 60 * 1000; // 15 minutes

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimits.get(ip);

  if (!entry || entry.resetAt < now) {
    rateLimits.set(ip, { count: 1, resetAt: now + RATE_WINDOW });
    return true;
  }

  if (entry.count >= RATE_LIMIT) {
    return false;
  }

  entry.count++;
  return true;
}

export async function POST(request: NextRequest) {
  // Rate limiting
  const ip = getClientIp(request);
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests", message: "Please try again later" },
      { status: 429 }
    );
  }

  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  // Validate input
  const validation = validateLoginInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      { error: "Validation Error", errors: validation.errors },
      { status: 400 }
    );
  }

  const { email, password } = validation.data!;

  // Find user
  const user = getUserByEmail(email);
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Invalid email or password" },
      { status: 401 }
    );
  }

  // Check if suspended
  if (user.status === "suspended") {
    return NextResponse.json(
      { error: "Forbidden", message: "Account is suspended" },
      { status: 403 }
    );
  }

  // Verify password
  const passwordValid = await verifyPassword(password, user.password_hash);
  if (!passwordValid) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Invalid email or password" },
      { status: 401 }
    );
  }

  // Generate tokens
  const tokens = generateTokenPair({ id: user.id, email: user.email });

  // Get waitlist position if applicable
  let waitlistPosition: number | undefined;
  if (user.status === "waitlisted") {
    const position = getWaitlistPosition(user.id);
    waitlistPosition = position?.position;
  }

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      bio: user.bio,
      photoUrl: user.photo_url,
      gender: user.gender,
      mode: user.mode,
      status: user.status,
      waitlistPosition,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresIn: tokens.expiresIn,
  });
}
