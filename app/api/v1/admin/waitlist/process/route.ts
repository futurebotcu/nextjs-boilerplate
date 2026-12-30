import { NextRequest, NextResponse } from "next/server";
import { processWaitlist } from "@/lib/gender-balance";
import { parseJsonBody, isValidMode } from "@/lib/validation";
import { Mode } from "@/lib/db";

export async function POST(request: NextRequest) {
  // Parse body (optional)
  const { data: body } = await parseJsonBody(request);

  const mode = body?.mode as Mode | undefined;
  const maxActivations = body?.maxActivations || 10;

  if (mode && !isValidMode(mode)) {
    return NextResponse.json(
      { error: "Bad Request", message: "Mode must be 'dating' or 'bff'" },
      { status: 400 }
    );
  }

  if (typeof maxActivations !== "number" || maxActivations < 1 || maxActivations > 100) {
    return NextResponse.json(
      { error: "Bad Request", message: "maxActivations must be between 1 and 100" },
      { status: 400 }
    );
  }

  const results: { mode: Mode; activated: number }[] = [];

  if (mode) {
    // Process specific mode
    const activated = processWaitlist(mode, maxActivations);
    results.push({ mode, activated });
  } else {
    // Process both modes
    const datingActivated = processWaitlist("dating", maxActivations);
    const bffActivated = processWaitlist("bff", maxActivations);
    results.push({ mode: "dating", activated: datingActivated });
    results.push({ mode: "bff", activated: bffActivated });
  }

  const totalActivated = results.reduce((sum, r) => sum + r.activated, 0);

  return NextResponse.json({
    success: true,
    results,
    totalActivated,
    timestamp: new Date().toISOString(),
  });
}
