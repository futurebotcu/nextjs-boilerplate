import { NextRequest, NextResponse } from "next/server";
import { getMatchById, scheduleMatchCall, getMatchTimeRemaining } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { parseJsonBody } from "@/lib/validation";

interface RouteParams {
  params: Promise<{ matchId: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { matchId } = await params;

  // Get match
  const match = getMatchById(matchId);

  if (!match) {
    return NextResponse.json(
      { error: "Not Found", message: "Eşleşme bulunamadı" },
      { status: 404 }
    );
  }

  // Check user is part of match
  if (match.user1_id !== user.id && match.user2_id !== user.id) {
    return NextResponse.json(
      { error: "Forbidden", message: "Bu eşleşmeye erişim yetkin yok" },
      { status: 403 }
    );
  }

  // Check match status
  if (match.status === "expired") {
    return NextResponse.json(
      {
        error: "Gone",
        message: "Bu eşleşmenin süresi doldu. 12 saat içinde görüşme planlanmadı.",
      },
      { status: 410 }
    );
  }

  if (match.status === "scheduled") {
    return NextResponse.json(
      {
        error: "Conflict",
        message: "Bu eşleşme için zaten bir görüşme planlandı",
        scheduledAt: match.scheduled_call_at,
      },
      { status: 409 }
    );
  }

  if (match.status === "completed") {
    return NextResponse.json(
      { error: "Conflict", message: "Bu eşleşme için görüşme zaten tamamlandı" },
      { status: 409 }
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

  const { scheduledAt } = body;

  if (!scheduledAt) {
    return NextResponse.json(
      { error: "Bad Request", message: "scheduledAt alanı gerekli" },
      { status: 400 }
    );
  }

  // Validate date format
  const scheduledDate = new Date(scheduledAt);
  if (isNaN(scheduledDate.getTime())) {
    return NextResponse.json(
      { error: "Bad Request", message: "Geçersiz tarih formatı" },
      { status: 400 }
    );
  }

  // Check time is in the future
  if (scheduledDate <= new Date()) {
    return NextResponse.json(
      { error: "Bad Request", message: "Görüşme zamanı gelecekte olmalı" },
      { status: 400 }
    );
  }

  // Check time is within match expiry
  const timeRemaining = getMatchTimeRemaining(match);
  if (timeRemaining === 0) {
    return NextResponse.json(
      { error: "Gone", message: "Eşleşme süresi doldu" },
      { status: 410 }
    );
  }

  // Schedule the call
  const updatedMatch = scheduleMatchCall(matchId, user.id, scheduledAt);

  if (!updatedMatch) {
    return NextResponse.json(
      { error: "Bad Request", message: "Görüşme planlanamadı. Zaman 12 saat içinde olmalı." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    match: {
      id: updatedMatch.id,
      status: updatedMatch.status,
      scheduledCallAt: updatedMatch.scheduled_call_at,
      expiresAt: updatedMatch.expires_at,
    },
    message: "Görüşme başarıyla planlandı!",
  });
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
      { error: "Not Found", message: "Eşleşme bulunamadı" },
      { status: 404 }
    );
  }

  if (match.user1_id !== user.id && match.user2_id !== user.id) {
    return NextResponse.json(
      { error: "Forbidden", message: "Bu eşleşmeye erişim yetkin yok" },
      { status: 403 }
    );
  }

  const timeRemaining = getMatchTimeRemaining(match);
  const hoursRemaining = Math.floor(timeRemaining / (1000 * 60 * 60));
  const minutesRemaining = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));

  return NextResponse.json({
    matchId: match.id,
    status: match.status,
    scheduledCallAt: match.scheduled_call_at,
    callCompletedAt: match.call_completed_at,
    expiresAt: match.expires_at,
    timeRemaining: {
      milliseconds: timeRemaining,
      formatted: timeRemaining > 0
        ? `${hoursRemaining} saat ${minutesRemaining} dakika`
        : "Süre doldu",
    },
    canSchedule: match.status === "pending" && timeRemaining > 0,
  });
}
