import { NextRequest, NextResponse } from "next/server";
import { invalidateRefreshToken } from "@/lib/auth";
import { parseJsonBody } from "@/lib/validation";

export async function POST(request: NextRequest) {
  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  const { refreshToken } = body;

  if (!refreshToken || typeof refreshToken !== "string") {
    return NextResponse.json(
      { error: "Bad Request", message: "Refresh token is required" },
      { status: 400 }
    );
  }

  // Invalidate refresh token
  invalidateRefreshToken(refreshToken);

  return NextResponse.json({ success: true });
}
