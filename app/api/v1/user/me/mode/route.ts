import { NextRequest, NextResponse } from "next/server";
import { updateUser } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { parseJsonBody, isValidMode } from "@/lib/validation";
import { processRegistration } from "@/lib/gender-balance";

const MODE_CHANGE_COOLDOWN_DAYS = 30;

export async function PUT(request: NextRequest) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  const { mode } = body;

  if (!mode || !isValidMode(mode)) {
    return NextResponse.json(
      { error: "Bad Request", message: "Mode must be 'dating' or 'bff'" },
      { status: 400 }
    );
  }

  // Check if same mode
  if (mode === user.mode) {
    return NextResponse.json(
      { error: "Bad Request", message: "Already in this mode" },
      { status: 400 }
    );
  }

  // Check cooldown
  if (user.last_mode_change) {
    const lastChange = new Date(user.last_mode_change);
    const cooldownEnd = new Date(lastChange.getTime() + MODE_CHANGE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000);

    if (new Date() < cooldownEnd) {
      const daysRemaining = Math.ceil((cooldownEnd.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
      return NextResponse.json(
        {
          error: "Too Early",
          message: `Mode can only be changed once every ${MODE_CHANGE_COOLDOWN_DAYS} days`,
          cooldownEndsAt: cooldownEnd.toISOString(),
          daysRemaining,
        },
        { status: 429 }
      );
    }
  }

  // Update mode and check gender balance for new mode
  const now = new Date().toISOString();
  updateUser(user.id, {
    mode,
    last_mode_change: now,
    status: "pending", // Reset to pending for new mode balance check
  });

  // Process with gender balance
  const result = processRegistration(user.id, mode, user.gender);

  return NextResponse.json({
    mode,
    status: result.status,
    waitlistPosition: result.position,
    lastModeChange: now,
    nextModeChangeAt: new Date(Date.now() + MODE_CHANGE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000).toISOString(),
  });
}
