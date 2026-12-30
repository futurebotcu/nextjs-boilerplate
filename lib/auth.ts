import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { NextRequest } from "next/server";
import {
  getUserById,
  createRefreshToken,
  getRefreshTokenByHash,
  deleteRefreshToken,
  deleteUserRefreshTokens,
  User,
} from "./db";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-in-production";
const ACCESS_TOKEN_EXPIRY = "7d";
const REFRESH_TOKEN_EXPIRY_DAYS = 30;
const BCRYPT_ROUNDS = 12;

export interface JWTPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate a JWT access token
 */
export function generateAccessToken(user: Pick<User, "id" | "email">): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

/**
 * Generate a refresh token and store it
 */
export function generateRefreshToken(userId: string): string {
  const token = crypto.randomBytes(64).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  createRefreshToken({
    id: crypto.randomUUID(),
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt.toISOString(),
    created_at: new Date().toISOString(),
  });

  return token;
}

/**
 * Generate both access and refresh tokens
 */
export function generateTokenPair(user: Pick<User, "id" | "email">): TokenPair {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user.id);

  return {
    accessToken,
    refreshToken,
    expiresIn: 7 * 24 * 60 * 60, // 7 days in seconds
  };
}

/**
 * Verify a JWT access token
 */
export function verifyAccessToken(token: string): JWTPayload | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as JWTPayload;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Verify and refresh tokens using a refresh token
 */
export function refreshTokens(refreshToken: string): TokenPair | null {
  const tokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
  const storedToken = getRefreshTokenByHash(tokenHash);

  if (!storedToken) {
    return null;
  }

  // Check expiry
  if (new Date(storedToken.expires_at) < new Date()) {
    deleteRefreshToken(tokenHash);
    return null;
  }

  const user = getUserById(storedToken.user_id);
  if (!user) {
    deleteRefreshToken(tokenHash);
    return null;
  }

  // Delete old refresh token (rotation)
  deleteRefreshToken(tokenHash);

  // Generate new token pair
  return generateTokenPair(user);
}

/**
 * Invalidate a refresh token (logout)
 */
export function invalidateRefreshToken(refreshToken: string): boolean {
  const tokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
  const storedToken = getRefreshTokenByHash(tokenHash);

  if (storedToken) {
    deleteRefreshToken(tokenHash);
    return true;
  }

  return false;
}

/**
 * Invalidate all refresh tokens for a user
 */
export function invalidateAllUserTokens(userId: string): void {
  deleteUserRefreshTokens(userId);
}

/**
 * Extract bearer token from Authorization header
 */
export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.slice(7);
}

/**
 * Get authenticated user from request
 */
export function getAuthenticatedUser(request: NextRequest): User | null {
  const authHeader = request.headers.get("authorization");
  const token = extractBearerToken(authHeader);

  if (!token) {
    return null;
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    return null;
  }

  const user = getUserById(payload.userId);
  if (!user || user.status === "suspended") {
    return null;
  }

  return user;
}

/**
 * Authentication middleware helper - returns error response or user
 */
export function requireAuth(request: NextRequest): { user: User } | { error: Response } {
  const user = getAuthenticatedUser(request);

  if (!user) {
    return {
      error: new Response(
        JSON.stringify({ error: "Unauthorized", message: "Valid authentication required" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }
      ),
    };
  }

  return { user };
}

/**
 * Require active user status
 */
export function requireActiveUser(request: NextRequest): { user: User } | { error: Response } {
  const result = requireAuth(request);

  if ("error" in result) {
    return result;
  }

  if (result.user.status !== "active") {
    return {
      error: new Response(
        JSON.stringify({
          error: "Forbidden",
          message: "Account is not active",
          status: result.user.status,
        }),
        {
          status: 403,
          headers: { "Content-Type": "application/json" },
        }
      ),
    };
  }

  return result;
}

/**
 * Generate a unique ID
 */
export function generateId(): string {
  return crypto.randomUUID();
}
