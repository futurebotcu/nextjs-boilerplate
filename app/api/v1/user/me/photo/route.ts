import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { parseJsonBody } from "@/lib/validation";
import crypto from "crypto";

// In production, this would use S3 presigned URLs like video uploads
// For now, we'll return a mock presigned URL structure

const PHOTO_UPLOAD_EXPIRY = 60 * 60; // 1 hour

export async function POST(request: NextRequest) {
  const authResult = requireAuth(request);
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

  const { fileName, fileSize, mimeType } = body;

  // Validate input
  if (!fileName || typeof fileName !== "string") {
    return NextResponse.json(
      { error: "Bad Request", message: "File name is required" },
      { status: 400 }
    );
  }

  if (!fileSize || typeof fileSize !== "number" || fileSize <= 0) {
    return NextResponse.json(
      { error: "Bad Request", message: "Valid file size is required" },
      { status: 400 }
    );
  }

  if (fileSize > 10 * 1024 * 1024) { // 10MB max for photos
    return NextResponse.json(
      { error: "Bad Request", message: "File size must be at most 10MB" },
      { status: 400 }
    );
  }

  if (!mimeType || !["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
    return NextResponse.json(
      { error: "Bad Request", message: "MIME type must be image/jpeg, image/png, or image/webp" },
      { status: 400 }
    );
  }

  // Generate upload details
  const uploadId = crypto.randomUUID();
  const extension = fileName.split(".").pop() || "jpg";
  const s3Key = `photos/${user.id}/${uploadId}.${extension}`;
  const expiresAt = new Date(Date.now() + PHOTO_UPLOAD_EXPIRY * 1000).toISOString();

  // In production, generate actual S3 presigned URL
  // For now, return a placeholder structure
  const uploadUrl = `https://${process.env.S3_BUCKET || "tanis-photos"}.s3.${process.env.S3_REGION || "eu-central-1"}.amazonaws.com/${s3Key}?uploadId=${uploadId}`;

  return NextResponse.json({
    uploadId,
    uploadUrl,
    s3Key,
    expiresAt,
  });
}
