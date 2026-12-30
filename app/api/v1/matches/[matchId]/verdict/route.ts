import { NextRequest, NextResponse } from "next/server";
import {
  getMatchById,
  getUserById,
  getCallSessionByMatch,
  submitVerdict,
  getUserVerdict,
  getVerdicts,
  checkMutualAccept,
  createConversation,
  getConversationByMatch,
  incrementConsecutiveRejects,
  resetConsecutiveRejects,
  endCallSession,
} from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { parseJsonBody } from "@/lib/validation";

// Video call duration limits (in seconds)
const MIN_CALL_DURATION_SECONDS = 180; // 3 minutes
const MAX_CALL_DURATION_SECONDS = 300; // 5 minutes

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

  // Get user's verdict
  const myVerdict = getUserVerdict(matchId, user.id);

  // Get all verdicts
  const allVerdicts = getVerdicts(matchId);

  // Check if other user has submitted
  const otherUserId = match.user1_id === user.id ? match.user2_id : match.user1_id;
  const otherVerdict = allVerdicts.find(v => v.user_id === otherUserId);

  // Check for mutual accept
  const isMutualAccept = checkMutualAccept(matchId);

  // Get conversation if opened
  const conversation = getConversationByMatch(matchId);

  return NextResponse.json({
    matchId,
    myVerdict: myVerdict?.verdict || null,
    myVerdictSubmittedAt: myVerdict?.created_at || null,
    partnerVerdictSubmitted: !!otherVerdict,
    // Don't reveal partner's verdict until both submitted
    partnerVerdict: isMutualAccept || (myVerdict && otherVerdict) ? otherVerdict?.verdict : null,
    isMutualAccept,
    dmOpened: !!conversation,
    conversationId: conversation?.id || null,
    status: !myVerdict
      ? "waiting_for_your_verdict"
      : !otherVerdict
        ? "waiting_for_partner"
        : isMutualAccept
          ? "mutual_accept"
          : "no_match",
  });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { matchId } = await params;

  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  const { verdict } = body;

  if (!verdict || !["accept", "reject"].includes(verdict)) {
    return NextResponse.json(
      { error: "Bad Request", message: "verdict must be 'accept' or 'reject'" },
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

  // Check if call session exists and is completed (or at least started)
  const session = getCallSessionByMatch(matchId);
  if (!session) {
    return NextResponse.json(
      { error: "Bad Request", message: "Önce görüntülü görüşme yapmalısınız" },
      { status: 400 }
    );
  }

  // Check call duration - must be at least 3 minutes (180 seconds)
  let callDuration = session.duration_seconds;

  // If call is still active, calculate current duration
  if (session.status === "active" && session.started_at) {
    const startTime = new Date(session.started_at).getTime();
    const now = Date.now();
    callDuration = Math.floor((now - startTime) / 1000);

    // If call has exceeded max duration, auto-end it
    if (callDuration >= MAX_CALL_DURATION_SECONDS) {
      endCallSession(matchId);
      callDuration = MAX_CALL_DURATION_SECONDS;
    }
  }

  // Validate minimum call duration
  if (!callDuration || callDuration < MIN_CALL_DURATION_SECONDS) {
    const remainingSeconds = MIN_CALL_DURATION_SECONDS - (callDuration || 0);
    const remainingMinutes = Math.ceil(remainingSeconds / 60);

    return NextResponse.json(
      {
        error: "Call Too Short",
        message: `Görüşme kalitesini anlamak için biraz daha konuşmalısınız. En az ${MIN_CALL_DURATION_SECONDS / 60} dakika görüşme gerekli.`,
        callDuration: callDuration || 0,
        minRequired: MIN_CALL_DURATION_SECONDS,
        remainingSeconds,
        remainingMinutes,
      },
      { status: 400 }
    );
  }

  // Handle consecutive reject tracking BEFORE submitting verdict
  let disciplineWarning: { type: string; message: string; suspendedUntil?: string } | null = null;

  if (verdict === "reject") {
    // Increment consecutive rejects and check for penalty
    const rejectResult = incrementConsecutiveRejects(user.id);

    if (rejectResult.penalized) {
      // User has been suspended for excessive selectivity
      disciplineWarning = {
        type: "excessive_selectivity",
        message: `Üst üste ${rejectResult.rejectCount} kez red verdiniz. Aşırı seçicilik nedeniyle hesabınız 1 hafta askıya alındı.`,
        suspendedUntil: rejectResult.suspendedUntil,
      };
    } else if (rejectResult.rejectCount === 2) {
      // Warning: one more reject will trigger penalty
      disciplineWarning = {
        type: "warning",
        message: "Dikkat: Bir sonraki red, aşırı seçicilik cezasına neden olacak ve hesabınız 1 hafta askıya alınacak.",
      };
    }
  } else {
    // User accepted - reset consecutive rejects
    resetConsecutiveRejects(user.id);
  }

  // Submit verdict
  const myVerdict = submitVerdict(matchId, user.id, verdict);

  // Check if both verdicts are in
  const allVerdicts = getVerdicts(matchId);
  const isMutualAccept = checkMutualAccept(matchId);

  let conversation = null;
  let message = "";

  if (allVerdicts.length === 2) {
    if (isMutualAccept) {
      // Open DM conversation
      const existingConversation = getConversationByMatch(matchId);
      if (!existingConversation) {
        conversation = createConversation(matchId, match.user1_id, match.user2_id);
      } else {
        conversation = existingConversation;
      }
      message = "Tebrikler! İkiniz de kabul ettiniz. DM açıldı!";
    } else {
      message = "Karar verildi. Maalesef bu sefer olmadı.";
    }
  } else {
    message = verdict === "accept"
      ? "Kararınız kaydedildi. Diğer kişinin kararı bekleniyor..."
      : "Kararınız kaydedildi.";
  }

  const otherUserId = match.user1_id === user.id ? match.user2_id : match.user1_id;
  const otherUser = getUserById(otherUserId);

  return NextResponse.json({
    success: true,
    verdict: myVerdict.verdict,
    submittedAt: myVerdict.created_at,
    bothSubmitted: allVerdicts.length === 2,
    isMutualAccept,
    conversation: conversation
      ? {
          id: conversation.id,
          openedAt: conversation.created_at,
          physicalMeetupDeadline: conversation.physical_meetup_deadline,
          partner: otherUser
            ? {
                id: otherUser.id,
                name: otherUser.name,
                photoUrl: otherUser.photo_url,
              }
            : null,
        }
      : null,
    callDuration: session.duration_seconds || callDuration,
    message,
    disciplineWarning,
  });
}
