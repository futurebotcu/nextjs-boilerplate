import { NextRequest, NextResponse } from "next/server";
import { getAllUsersWaitlist, getUserById, Mode } from "@/lib/db";
import { isValidMode } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const modeParam = url.searchParams.get("mode");

  let mode: Mode | undefined;
  if (modeParam) {
    if (!isValidMode(modeParam)) {
      return NextResponse.json(
        { error: "Bad Request", message: "Mode must be 'dating' or 'bff'" },
        { status: 400 }
      );
    }
    mode = modeParam;
  }

  const waitlist = getAllUsersWaitlist(mode);

  // Enrich with user info
  const enrichedWaitlist = waitlist.map((entry) => {
    const user = getUserById(entry.user_id);
    return {
      position: entry.position,
      mode: entry.mode,
      createdAt: entry.created_at,
      user: user
        ? {
            id: user.id,
            email: user.email,
            name: user.name,
            gender: user.gender,
          }
        : null,
    };
  });

  // Group by mode
  const grouped = {
    dating: enrichedWaitlist.filter((e) => e.mode === "dating"),
    bff: enrichedWaitlist.filter((e) => e.mode === "bff"),
  };

  return NextResponse.json({
    waitlist: mode ? enrichedWaitlist : grouped,
    counts: {
      dating: grouped.dating.length,
      bff: grouped.bff.length,
      total: enrichedWaitlist.length,
    },
    timestamp: new Date().toISOString(),
  });
}
