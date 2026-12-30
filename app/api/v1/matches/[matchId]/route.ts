import { NextRequest, NextResponse } from "next/server";
import {
  getMatchById,
  deleteMatch,
  getUserById,
  incrementPassCount,
  PASS_SUSPENSION_DAYS,
} from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";

interface RouteParams {
  params: Promise<{ matchId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { matchId } = await params;

  const match = getMatchById(matchId);

  if (!match) {
    return NextResponse.json(
      { error: "Not Found", message: "Match not found" },
      { status: 404 }
    );
  }

  // Check user is part of match
  if (match.user1_id !== user.id && match.user2_id !== user.id) {
    return NextResponse.json(
      { error: "Forbidden", message: "Not your match" },
      { status: 403 }
    );
  }

  const otherUserId = match.user1_id === user.id ? match.user2_id : match.user1_id;
  const otherUser = getUserById(otherUserId);

  return NextResponse.json({
    id: match.id,
    createdAt: match.created_at,
    mode: match.mode,
    user: otherUser
      ? {
          id: otherUser.id,
          name: otherUser.name,
          bio: otherUser.bio,
          photoUrl: otherUser.photo_url,
          gender: otherUser.gender,
        }
      : null,
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { matchId } = await params;

  const match = getMatchById(matchId);

  if (!match) {
    return NextResponse.json(
      { error: "Not Found", message: "Match not found" },
      { status: 404 }
    );
  }

  // Check user is part of match
  if (match.user1_id !== user.id && match.user2_id !== user.id) {
    return NextResponse.json(
      { error: "Forbidden", message: "Not your match" },
      { status: 403 }
    );
  }

  // Check if this is a "pass" on a scheduled call
  // Passing on a scheduled call triggers the pass penalty system
  let passWarning: { type: string; message: string; suspendedUntil?: string } | null = null;

  if (match.status === "scheduled") {
    // This is a pass on a scheduled video call
    const passResult = incrementPassCount(user.id);

    if (passResult.suspended) {
      // User has been suspended for 30 days
      passWarning = {
        type: "pass_suspension",
        message: `${passResult.passCount}. kez randevuyu pas geçtiniz. Hesabınız ${PASS_SUSPENSION_DAYS} gün askıya alındı.`,
        suspendedUntil: passResult.suspendedUntil,
      };
    } else if (passResult.passCount === 1) {
      // First pass - warning
      passWarning = {
        type: "warning",
        message: `Dikkat: Bu ilk pas geçmeniz. Bir sonraki pas, hesabınızın ${PASS_SUSPENSION_DAYS} gün askıya alınmasına neden olacak.`,
      };
    }
  }

  const deleted = deleteMatch(matchId, user.id);

  if (!deleted) {
    return NextResponse.json(
      { error: "Internal Error", message: "Failed to unmatch" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    wasScheduledCall: match.status === "scheduled",
    disciplineWarning: passWarning,
  });
}
