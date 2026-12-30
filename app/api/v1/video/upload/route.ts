import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/auth";
import { validateVideoUpload, parseJsonBody } from "@/lib/validation";
import { generatePresignedUpload } from "@/lib/video-upload";

// Rate limiting for video uploads
const rateLimits = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5; // 5 uploads per hour
const RATE_WINDOW = 60 * 60 * 1000; // 1 hour

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = rateLimits.get(userId);

  if (!entry || entry.resetAt < now) {
    rateLimits.set(userId, { count: 1, resetAt: now + RATE_WINDOW });
    return true;
  }

  if (entry.count >= RATE_LIMIT) {
    return false;
  }

  entry.count++;
  return true;
}

export async function POST(request: NextRequest) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  // Check rate limit
  if (!checkRateLimit(user.id)) {
    return NextResponse.json(
      {
        error: "Rate Limit Exceeded",
        message: "Too many video uploads. Please try again later.",
        limit: RATE_LIMIT,
        window: "1 hour",
      },
      { status: 429 }
    );
  }

  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  // Validate input
  const validation = validateVideoUpload(body);
  if (!validation.valid) {
    return NextResponse.json(
      { error: "Validation Error", errors: validation.errors },
      { status: 400 }
    );
  }

  const { fileName, fileSize, mimeType } = validation.data!;

  try {
    // Generate presigned URL
    const result = await generatePresignedUpload(user.id, fileName, fileSize, mimeType);

    return NextResponse.json({
      uploadId: result.uploadId,
      uploadUrl: result.uploadUrl,
      expiresAt: result.expiresAt,
      instructions: {
        method: "PUT",
        headers: {
          "Content-Type": mimeType,
          "Content-Length": fileSize.toString(),
        },
      },
    });
  } catch (error) {
    console.error("Failed to generate presigned URL:", error);
    return NextResponse.json(
      { error: "Internal Error", message: "Failed to initialize upload" },
      { status: 500 }
    );
  }
}
