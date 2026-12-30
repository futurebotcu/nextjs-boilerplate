import { NextRequest, NextResponse } from "next/server";
import {
  getUserById,
  createSwipe,
  getSwipe,
  createMatch,
  checkMutualLike,
  getDailyLimits,
  incrementLikeCount,
} from "@/lib/db";
import { requireActiveUser, generateId } from "@/lib/auth";
import { validateSwipeInput, parseJsonBody, getTodayDateString } from "@/lib/validation";

const MAX_LIKES_PER_DAY = 20;

export async function POST(request: NextRequest) {
  const authResult = requireActiveUser(request);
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
  const validation = validateSwipeInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      { error: "Validation Error", errors: validation.errors },
      { status: 400 }
    );
  }

  const { targetUserId, action } = validation.data!;

  // Cannot swipe on yourself
  if (targetUserId === user.id) {
    return NextResponse.json(
      { error: "Bad Request", message: "Cannot swipe on yourself" },
      { status: 400 }
    );
  }

  // Check target user exists and is active
  const targetUser = getUserById(targetUserId);
  if (!targetUser || targetUser.status !== "active") {
    return NextResponse.json(
      { error: "Not Found", message: "User not found" },
      { status: 404 }
    );
  }

  // Check target is in same mode
  if (targetUser.mode !== user.mode) {
    return NextResponse.json(
      { error: "Bad Request", message: "User is not in the same mode" },
      { status: 400 }
    );
  }

  // Check if already swiped
  const existingSwipe = getSwipe(user.id, targetUserId, user.mode);
  if (existingSwipe) {
    return NextResponse.json(
      { error: "Conflict", message: "Already swiped on this user" },
      { status: 409 }
    );
  }

  // Check daily like limit (only for likes)
  if (action === "like") {
    const today = getTodayDateString();
    const dailyLimits = getDailyLimits(user.id, today);

    if (dailyLimits.like_count >= MAX_LIKES_PER_DAY) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      return NextResponse.json(
        {
          error: "Rate Limit Exceeded",
          message: "Daily like limit reached",
          limit: MAX_LIKES_PER_DAY,
          nextLikeAt: tomorrow.toISOString(),
        },
        { status: 429 }
      );
    }

    // Increment like count
    incrementLikeCount(user.id, today);
  }

  // Create swipe
  createSwipe({
    id: generateId(),
    swiper_id: user.id,
    swiped_id: targetUserId,
    action,
    mode: user.mode,
    created_at: new Date().toISOString(),
  });

  // Check for match (only if like)
  let matchCreated = false;
  let matchId: string | undefined;

  if (action === "like" && checkMutualLike(user.id, targetUserId, user.mode)) {
    matchId = generateId();
    try {
      createMatch({
        id: matchId,
        user1_id: user.id < targetUserId ? user.id : targetUserId,
        user2_id: user.id < targetUserId ? targetUserId : user.id,
        mode: user.mode,
        created_at: new Date().toISOString(),
      });
      matchCreated = true;
    } catch {
      // Match might already exist
      matchCreated = false;
    }
  }

  // Get remaining likes for today
  const today = getTodayDateString();
  const finalLimits = getDailyLimits(user.id, today);

  return NextResponse.json({
    success: true,
    action,
    matchCreated,
    match: matchCreated
      ? {
          id: matchId,
          user: {
            id: targetUser.id,
            name: targetUser.name,
            photoUrl: targetUser.photo_url,
          },
        }
      : undefined,
    remainingLikesToday: MAX_LIKES_PER_DAY - finalLimits.like_count,
  });
}
