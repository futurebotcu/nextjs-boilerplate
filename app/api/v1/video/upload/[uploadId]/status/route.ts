import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getUploadStatus } from "@/lib/video-upload";

interface RouteParams {
  params: Promise<{ uploadId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const authResult = requireAuth(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { uploadId } = await params;

  if (!uploadId) {
    return NextResponse.json(
      { error: "Bad Request", message: "Upload ID is required" },
      { status: 400 }
    );
  }

  const status = getUploadStatus(uploadId, user.id);

  if (!status) {
    return NextResponse.json(
      { error: "Not Found", message: "Upload not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    uploadId: status.uploadId,
    status: status.status,
    fileSize: status.fileSize,
    durationSeconds: status.durationSeconds,
    createdAt: status.createdAt,
    updatedAt: status.updatedAt,
  });
}
