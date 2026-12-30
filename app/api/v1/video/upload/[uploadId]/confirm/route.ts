import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/auth";
import { confirmUpload } from "@/lib/video-upload";

interface RouteParams {
  params: Promise<{ uploadId: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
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

  const result = await confirmUpload(uploadId, user.id);

  if (!result.success) {
    const statusCode = result.error === "Unauthorized" ? 403 : 400;
    return NextResponse.json(
      { error: result.error === "Unauthorized" ? "Forbidden" : "Bad Request", message: result.error },
      { status: statusCode }
    );
  }

  return NextResponse.json({
    success: true,
    message: "Upload confirmed. Processing started.",
    uploadId,
  });
}
