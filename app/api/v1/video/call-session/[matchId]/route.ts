import { NextRequest, NextResponse } from "next/server";
import {
  getMatchById,
  getUserById,
  getCallSessionByMatch,
  createCallSession,
  startCallSession,
  endCallSession,
} from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { generateIcebreakerQuestions } from "@/lib/icebreaker";
import { parseJsonBody } from "@/lib/validation";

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
      { error: "Forbidden", message: "Bu eşleşmeye erişim yetkiniz yok" },
      { status: 403 }
    );
  }

  // Check match status
  if (match.status !== "scheduled") {
    return NextResponse.json(
      { error: "Bad Request", message: "Görüşme henüz planlanmamış veya zaten tamamlanmış" },
      { status: 400 }
    );
  }

  // Get or create call session
  let session = getCallSessionByMatch(matchId);

  if (!session) {
    session = createCallSession(matchId);
  }

  // Get other user
  const otherUserId = match.user1_id === user.id ? match.user2_id : match.user1_id;
  const otherUser = getUserById(otherUserId);

  if (!otherUser) {
    return NextResponse.json(
      { error: "Not Found", message: "Diğer kullanıcı bulunamadı" },
      { status: 404 }
    );
  }

  // Generate icebreaker questions if session is pending or just started
  let icebreakerQuestions = session.icebreaker_questions
    ? JSON.parse(session.icebreaker_questions)
    : null;

  if (!icebreakerQuestions) {
    const questions = generateIcebreakerQuestions(user, otherUser, match.mode);
    icebreakerQuestions = questions;

    // Start the session with questions
    startCallSession(matchId, questions.map(q => q.question));
    session = getCallSessionByMatch(matchId);
  }

  return NextResponse.json({
    sessionId: session?.id,
    matchId: match.id,
    status: session?.status,
    scheduledAt: match.scheduled_call_at,
    startedAt: session?.started_at,
    partner: {
      id: otherUser.id,
      name: otherUser.name,
      photoUrl: otherUser.photo_url,
      bio: otherUser.bio,
    },
    icebreakerQuestions: icebreakerQuestions,
    tips: [
      "Rahat ol ve kendin ol",
      "Karşındaki kişiyi dinle",
      "Sorulara samimi cevaplar ver",
      "Görüşme bitince kararını ver",
    ],
  });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { matchId } = await params;

  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  const { action } = body;

  if (!action || !["start", "end"].includes(action)) {
    return NextResponse.json(
      { error: "Bad Request", message: "action must be 'start' or 'end'" },
      { status: 400 }
    );
  }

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
      { error: "Forbidden", message: "Bu eşleşmeye erişim yetkiniz yok" },
      { status: 403 }
    );
  }

  let session = getCallSessionByMatch(matchId);

  if (action === "start") {
    if (!session) {
      session = createCallSession(matchId);
    }

    if (session.status === "active") {
      return NextResponse.json({
        success: true,
        message: "Görüşme zaten başlamış",
        session: {
          id: session.id,
          status: session.status,
          startedAt: session.started_at,
        },
      });
    }

    // Get other user for generating questions
    const otherUserId = match.user1_id === user.id ? match.user2_id : match.user1_id;
    const otherUser = getUserById(otherUserId);

    if (otherUser) {
      const questions = generateIcebreakerQuestions(user, otherUser, match.mode);
      session = startCallSession(matchId, questions.map(q => q.question));
    }

    return NextResponse.json({
      success: true,
      message: "Görüşme başlatıldı",
      session: {
        id: session?.id,
        status: session?.status,
        startedAt: session?.started_at,
      },
    });
  }

  if (action === "end") {
    if (!session || session.status !== "active") {
      return NextResponse.json(
        { error: "Bad Request", message: "Aktif görüşme bulunamadı" },
        { status: 400 }
      );
    }

    session = endCallSession(matchId);

    return NextResponse.json({
      success: true,
      message: "Görüşme sonlandırıldı",
      session: {
        id: session?.id,
        status: session?.status,
        startedAt: session?.started_at,
        endedAt: session?.ended_at,
        durationSeconds: session?.duration_seconds,
      },
      nextStep: "Şimdi kararınızı verin: /api/v1/matches/{matchId}/verdict",
    });
  }

  return NextResponse.json({ error: "Bad Request" }, { status: 400 });
}
