import { NextRequest, NextResponse } from "next/server";
import { updateUser } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { validateProfileUpdate, parseJsonBody, getTodayDateString } from "@/lib/validation";
import { getWaitlistPosition } from "@/lib/gender-balance";
import { getDailyLimits } from "@/lib/db";

export async function GET(request: NextRequest) {
  const authResult = requireAuth(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const today = getTodayDateString();
  const dailyLimits = getDailyLimits(user.id, today);

  // Get waitlist position if applicable
  let waitlistPosition: number | undefined;
  if (user.status === "waitlisted") {
    const position = getWaitlistPosition(user.id);
    waitlistPosition = position?.position;
  }

  return NextResponse.json({
    id: user.id,
    email: user.email,
    name: user.name,
    bio: user.bio,
    photoUrl: user.photo_url,
    gender: user.gender,
    mode: user.mode,
    status: user.status,
    waitlistPosition,
    todayPostCount: dailyLimits.post_count,
    todayLikeCount: dailyLimits.like_count,
    createdAt: user.created_at,
  });
}

export async function PATCH(request: NextRequest) {
  const authResult = requireAuth(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  // Validate input
  const validation = validateProfileUpdate(body);
  if (!validation.valid) {
    return NextResponse.json(
      { error: "Validation Error", errors: validation.errors },
      { status: 400 }
    );
  }

  const updates = validation.data!;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "Bad Request", message: "No updates provided" },
      { status: 400 }
    );
  }

  // Update user
  const updatedUser = updateUser(user.id, updates);

  if (!updatedUser) {
    return NextResponse.json(
      { error: "Internal Error", message: "Failed to update profile" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    id: updatedUser.id,
    email: updatedUser.email,
    name: updatedUser.name,
    bio: updatedUser.bio,
    photoUrl: updatedUser.photo_url,
    gender: updatedUser.gender,
    mode: updatedUser.mode,
    status: updatedUser.status,
    updatedAt: updatedUser.updated_at,
  });
}
