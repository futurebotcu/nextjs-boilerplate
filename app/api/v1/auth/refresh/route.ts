import { NextRequest, NextResponse } from "next/server";
import { refreshTokens, verifyAccessToken } from "@/lib/auth";
import { getUserById } from "@/lib/db";
import { parseJsonBody } from "@/lib/validation";
import { getWaitlistPosition } from "@/lib/gender-balance";

export async function POST(request: NextRequest) {
  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  const { refreshToken } = body;

  if (!refreshToken || typeof refreshToken !== "string") {
    return NextResponse.json(
      { error: "Bad Request", message: "Refresh token is required" },
      { status: 400 }
    );
  }

  // Refresh tokens
  const newTokens = refreshTokens(refreshToken);

  if (!newTokens) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Invalid or expired refresh token" },
      { status: 401 }
    );
  }

  // Get user from new access token
  const payload = verifyAccessToken(newTokens.accessToken);
  if (!payload) {
    return NextResponse.json(
      { error: "Internal Error", message: "Failed to verify new token" },
      { status: 500 }
    );
  }

  const user = getUserById(payload.userId);
  if (!user) {
    return NextResponse.json(
      { error: "Not Found", message: "User not found" },
      { status: 404 }
    );
  }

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
    accessToken: newTokens.accessToken,
    refreshToken: newTokens.refreshToken,
    expiresIn: newTokens.expiresIn,
  });
}
