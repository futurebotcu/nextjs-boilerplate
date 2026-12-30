import { NextRequest, NextResponse } from "next/server";
import { createUser, getUserByEmail } from "@/lib/db";
import { hashPassword, generateTokenPair, generateId } from "@/lib/auth";
import { validateRegisterInput, parseJsonBody } from "@/lib/validation";
import { processRegistration } from "@/lib/gender-balance";

// Rate limiting (in-memory, not production-ready for distributed systems)
const rateLimits = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5; // 5 requests
const RATE_WINDOW = 60 * 60 * 1000; // 1 hour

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
  const validation = validateRegisterInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      { error: "Validation Error", errors: validation.errors },
      { status: 400 }
    );
  }

  const { email, password, name, gender, mode } = validation.data!;

  // Check if user exists
  const existingUser = getUserByEmail(email);
  if (existingUser) {
    return NextResponse.json(
      { error: "Conflict", message: "Email already registered" },
      { status: 409 }
    );
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Create user with pending status
  const userId = generateId();
  const user = createUser({
    id: userId,
    email,
    password_hash: passwordHash,
    name,
    bio: "",
    photo_url: "",
    gender,
    mode,
    status: "pending",
    last_mode_change: null,
  });

  // Process registration (check gender balance)
  const registrationResult = processRegistration(userId, mode, gender);

  // Generate tokens
  const tokens = generateTokenPair({ id: user.id, email: user.email });

  return NextResponse.json(
    {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        gender: user.gender,
        mode: user.mode,
        status: registrationResult.status,
        waitlistPosition: registrationResult.position,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
    },
    { status: 201 }
  );
}
