import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getWaitlistPosition } from "@/lib/gender-balance";

export async function GET(request: NextRequest) {
  const authResult = requireAuth(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  if (user.status !== "waitlisted") {
    return NextResponse.json(
      {
        onWaitlist: false,
        status: user.status,
      }
    );
  }

  const position = getWaitlistPosition(user.id);

  if (!position) {
    return NextResponse.json(
      {
        onWaitlist: false,
        status: user.status,
        message: "Waitlist position not found",
      }
    );
  }

  return NextResponse.json({
    onWaitlist: true,
    position: position.position,
    mode: position.mode,
  });
}
