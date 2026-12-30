import { NextRequest, NextResponse } from "next/server";
import { expireOldMatches } from "@/lib/db";

// This endpoint should be called by a cron job every hour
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
    const expiredCount = expireOldMatches();

    return NextResponse.json({
      success: true,
      expiredMatches: expiredCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error expiring matches:", error);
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
