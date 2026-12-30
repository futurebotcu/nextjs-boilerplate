import { NextRequest, NextResponse } from "next/server";
import {
  getMatchById,
  getUserById,
  getMeetupCheckins,
  createMeetupCheckin,
  getPhysicalMeetup,
  checkProximityAndComplete,
  calculateDistanceMeters,
  getConversationByMatch,
  CHECKIN_PROXIMITY_METERS,
  CHECKIN_EXPIRY_MINUTES,
  PHYSICAL_MEETUP_DEADLINE_HOURS,
} from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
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

  // Get existing check-ins
  const checkins = getMeetupCheckins(matchId);
  const myCheckin = checkins.find(c => c.user_id === user.id);

  const otherUserId = match.user1_id === user.id ? match.user2_id : match.user1_id;
  const partnerCheckin = checkins.find(c => c.user_id === otherUserId);
  const partner = getUserById(otherUserId);

  // Get physical meetup if completed
  const meetup = getPhysicalMeetup(matchId);

  // Get conversation for deadline info
  const conversation = getConversationByMatch(matchId);

  // Calculate deadline info
  let deadlineInfo = null;
  if (conversation?.physical_meetup_deadline && !meetup) {
    const deadline = new Date(conversation.physical_meetup_deadline);
    const now = new Date();
    const remainingMs = deadline.getTime() - now.getTime();
    const remainingHours = Math.max(0, Math.floor(remainingMs / (1000 * 60 * 60)));
    const remainingDays = Math.floor(remainingHours / 24);

    deadlineInfo = {
      deadline: conversation.physical_meetup_deadline,
      remainingHours,
      remainingDays,
      isExpired: remainingMs <= 0,
      warningLevel: remainingHours <= 24 ? "critical" : remainingHours <= 72 ? "warning" : "normal",
    };
  }

  // Calculate distance if both checked in
  let distance = null;
  if (myCheckin && partnerCheckin) {
    distance = Math.round(calculateDistanceMeters(
      myCheckin.latitude, myCheckin.longitude,
      partnerCheckin.latitude, partnerCheckin.longitude
    ));
  }

  // Check if check-ins are still valid (not expired)
  const now = new Date();
  const expiryMs = CHECKIN_EXPIRY_MINUTES * 60 * 1000;

  const myCheckinValid = myCheckin
    ? (now.getTime() - new Date(myCheckin.checked_in_at).getTime()) < expiryMs
    : false;

  const partnerCheckinValid = partnerCheckin
    ? (now.getTime() - new Date(partnerCheckin.checked_in_at).getTime()) < expiryMs
    : false;

  return NextResponse.json({
    matchId,
    meetupCompleted: !!meetup,
    meetup: meetup
      ? {
          completedAt: meetup.completed_at,
          location: {
            latitude: meetup.location_lat,
            longitude: meetup.location_lng,
          },
        }
      : null,
    physicalMeetupDeadline: deadlineInfo,
    myCheckin: myCheckin
      ? {
          checkedInAt: myCheckin.checked_in_at,
          isValid: myCheckinValid,
          expiresIn: myCheckinValid
            ? Math.round((expiryMs - (now.getTime() - new Date(myCheckin.checked_in_at).getTime())) / 1000)
            : 0,
        }
      : null,
    partnerCheckin: partnerCheckin
      ? {
          checkedIn: true,
          isValid: partnerCheckinValid,
          name: partner?.name,
        }
      : {
          checkedIn: false,
          name: partner?.name,
        },
    distance: distance !== null
      ? {
          meters: distance,
          withinProximity: distance <= CHECKIN_PROXIMITY_METERS,
        }
      : null,
    requirements: {
      proximityMeters: CHECKIN_PROXIMITY_METERS,
      checkinExpiryMinutes: CHECKIN_EXPIRY_MINUTES,
      meetupDeadlineHours: PHYSICAL_MEETUP_DEADLINE_HOURS,
    },
    canComplete: myCheckinValid && partnerCheckinValid && distance !== null && distance <= CHECKIN_PROXIMITY_METERS,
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

  const { latitude, longitude } = body;

  // Validate coordinates
  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return NextResponse.json(
      { error: "Bad Request", message: "latitude ve longitude sayı olmalıdır" },
      { status: 400 }
    );
  }

  if (latitude < -90 || latitude > 90) {
    return NextResponse.json(
      { error: "Bad Request", message: "latitude -90 ile 90 arasında olmalıdır" },
      { status: 400 }
    );
  }

  if (longitude < -180 || longitude > 180) {
    return NextResponse.json(
      { error: "Bad Request", message: "longitude -180 ile 180 arasında olmalıdır" },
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

  // Check if already completed
  const existingMeetup = getPhysicalMeetup(matchId);
  if (existingMeetup) {
    return NextResponse.json(
      {
        error: "Conflict",
        message: "Bu buluşma zaten tamamlandı",
        meetup: {
          completedAt: existingMeetup.completed_at,
        },
      },
      { status: 409 }
    );
  }

  // Create/update check-in
  const checkin = createMeetupCheckin(matchId, user.id, latitude, longitude);

  // Try to complete the meetup
  const meetup = checkProximityAndComplete(matchId);

  // Get partner info
  const otherUserId = match.user1_id === user.id ? match.user2_id : match.user1_id;
  const partner = getUserById(otherUserId);
  const checkins = getMeetupCheckins(matchId);
  const partnerCheckin = checkins.find(c => c.user_id === otherUserId);

  // Calculate distance if partner also checked in
  let distance = null;
  if (partnerCheckin) {
    distance = Math.round(calculateDistanceMeters(
      latitude, longitude,
      partnerCheckin.latitude, partnerCheckin.longitude
    ));
  }

  if (meetup) {
    return NextResponse.json({
      success: true,
      meetupCompleted: true,
      message: "Tebrikler! Fiziksel buluşma doğrulandı!",
      meetup: {
        id: meetup.id,
        completedAt: meetup.completed_at,
        location: {
          latitude: meetup.location_lat,
          longitude: meetup.location_lng,
        },
      },
      badge: {
        name: "Gerçek Buluşma",
        description: "İlk fiziksel buluşmanızı gerçekleştirdiniz!",
        icon: "handshake",
      },
    });
  }

  return NextResponse.json({
    success: true,
    meetupCompleted: false,
    checkin: {
      id: checkin.id,
      checkedInAt: checkin.checked_in_at,
      expiresIn: CHECKIN_EXPIRY_MINUTES * 60, // seconds
    },
    partner: {
      name: partner?.name,
      checkedIn: !!partnerCheckin,
    },
    distance: distance !== null
      ? {
          meters: distance,
          withinProximity: distance <= CHECKIN_PROXIMITY_METERS,
          message: distance <= CHECKIN_PROXIMITY_METERS
            ? `${partner?.name} ${distance}m uzaklıkta!`
            : `${partner?.name} ${distance}m uzaklıkta. ${CHECKIN_PROXIMITY_METERS}m içinde olmalısınız.`,
        }
      : null,
    message: partnerCheckin
      ? distance && distance <= CHECKIN_PROXIMITY_METERS
        ? "Her ikiniz de yakınsınız! Buluşma doğrulanıyor..."
        : `Check-in yapıldı. ${partner?.name} ile ${CHECKIN_PROXIMITY_METERS}m içinde olmalısınız.`
      : `Check-in yapıldı. ${partner?.name}'in de check-in yapması bekleniyor.`,
  });
}
