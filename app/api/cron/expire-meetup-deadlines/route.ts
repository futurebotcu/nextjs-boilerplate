import { NextRequest, NextResponse } from "next/server";
import {
  getExpiredMeetupConversations,
  expireConversationNoMeetup,
  applyMeetupNoShowPenalty,
  getConversationById,
  getMeetupCheckins,
} from "@/lib/db";

// This endpoint should be called by a cron job every hour
// Handles 5-day (120 hour) physical meetup deadline
// Vercel Cron: add to vercel.json or use Vercel Dashboard
// Example: "0 * * * *" (every hour)

export async function GET(request: NextRequest) {
  // Verify cron secret for security
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  // In production, require authorization
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const expiredConversations = getExpiredMeetupConversations();
    let expiredCount = 0;
    let penaltiesApplied = 0;
    const details: {
      conversationId: string;
      matchId: string;
      penalizedUsers: string[];
    }[] = [];

    for (const conversation of expiredConversations) {
      // Determine who was passive (no check-in attempts)
      const checkins = getMeetupCheckins(conversation.match_id);
      const user1CheckedIn = checkins.some(c => c.user_id === conversation.user1_id);
      const user2CheckedIn = checkins.some(c => c.user_id === conversation.user2_id);

      const penalizedUsers: string[] = [];

      // Apply penalty to users who never attempted check-in
      // If neither checked in, both get penalty
      // If one checked in, only the passive one gets penalty
      if (!user1CheckedIn) {
        applyMeetupNoShowPenalty(conversation.user1_id, conversation.match_id);
        penalizedUsers.push(conversation.user1_id);
        penaltiesApplied++;
      }

      if (!user2CheckedIn) {
        applyMeetupNoShowPenalty(conversation.user2_id, conversation.match_id);
        penalizedUsers.push(conversation.user2_id);
        penaltiesApplied++;
      }

      // Expire the conversation
      expireConversationNoMeetup(conversation.id);
      expiredCount++;

      details.push({
        conversationId: conversation.id,
        matchId: conversation.match_id,
        penalizedUsers,
      });
    }

    return NextResponse.json({
      success: true,
      expiredConversations: expiredCount,
      penaltiesApplied,
      details,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error expiring meetup deadlines:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// Also allow POST for flexibility
export async function POST(request: NextRequest) {
  return GET(request);
}
