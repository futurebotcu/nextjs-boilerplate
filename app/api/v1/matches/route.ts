import { NextRequest, NextResponse } from "next/server";
import { getUserMatches, getUserById, getMatchTimeRemaining, expireOldMatches } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  // Expire old matches first
  expireOldMatches();

  // Get matches for user's current mode
  const matches = getUserMatches(user.id, user.mode);

  // Enrich with other user's info and time remaining
  const enrichedMatches = matches.map((match) => {
    const otherUserId = match.user1_id === user.id ? match.user2_id : match.user1_id;
    const otherUser = getUserById(otherUserId);
    const timeRemaining = getMatchTimeRemaining(match);
    const hoursRemaining = Math.floor(timeRemaining / (1000 * 60 * 60));
    const minutesRemaining = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));

    return {
      id: match.id,
      createdAt: match.created_at,
      mode: match.mode,
      status: match.status,
      scheduledCallAt: match.scheduled_call_at,
      expiresAt: match.expires_at,
      timeRemaining: match.status === "pending" ? {
        milliseconds: timeRemaining,
        formatted: `${hoursRemaining}s ${minutesRemaining}dk`,
        urgent: timeRemaining < 2 * 60 * 60 * 1000, // Less than 2 hours
      } : null,
      user: otherUser
        ? {
            id: otherUser.id,
            name: otherUser.name,
            bio: otherUser.bio,
            photoUrl: otherUser.photo_url,
            gender: otherUser.gender,
          }
        : null,
    };
  });

  // Separate by status
  const pending = enrichedMatches.filter(m => m.status === "pending");
  const scheduled = enrichedMatches.filter(m => m.status === "scheduled");
  const completed = enrichedMatches.filter(m => m.status === "completed");

  return NextResponse.json({
    matches: enrichedMatches,
    grouped: {
      pending,
      scheduled,
      completed,
    },
    counts: {
      total: enrichedMatches.length,
      pending: pending.length,
      scheduled: scheduled.length,
      completed: completed.length,
    },
  });
}
