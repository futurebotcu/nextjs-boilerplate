import { NextRequest, NextResponse } from "next/server";
import { getUserById, updateUser, UserStatus, processVoucheePenalty } from "@/lib/db";
import { parseJsonBody } from "@/lib/validation";
import { getWaitlistPosition } from "@/lib/gender-balance";

interface RouteParams {
  params: Promise<{ userId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { userId } = await params;

  if (!userId) {
    return NextResponse.json(
      { error: "Bad Request", message: "User ID is required" },
      { status: 400 }
    );
  }

  const user = getUserById(userId);

  if (!user) {
    return NextResponse.json(
      { error: "Not Found", message: "User not found" },
      { status: 404 }
    );
  }

  let waitlistPosition: number | undefined;
  if (user.status === "waitlisted") {
    const position = getWaitlistPosition(userId);
    waitlistPosition = position?.position;
  }

  return NextResponse.json({
    id: user.id,
    email: user.email,
    name: user.name,
    bio: user.bio,
    photoUrl: user.photo_url,
    gender: user.gender,
    mode: user.mode,
    status: user.status,
    waitlistPosition,
    lastModeChange: user.last_mode_change,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  });
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const { userId } = await params;

  if (!userId) {
    return NextResponse.json(
      { error: "Bad Request", message: "User ID is required" },
      { status: 400 }
    );
  }

  const user = getUserById(userId);

  if (!user) {
    return NextResponse.json(
      { error: "Not Found", message: "User not found" },
      { status: 404 }
    );
  }

  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  // Only allow status updates from admin
  const { status, banReason } = body;

  if (!status) {
    return NextResponse.json(
      { error: "Bad Request", message: "Status is required" },
      { status: 400 }
    );
  }

  const validStatuses: UserStatus[] = ["pending", "active", "waitlisted", "suspended"];
  if (!validStatuses.includes(status)) {
    return NextResponse.json(
      { error: "Bad Request", message: `Status must be one of: ${validStatuses.join(", ")}` },
      { status: 400 }
    );
  }

  // If suspending user, apply penalties to vouchers
  let penaltiesApplied = 0;
  if (status === "suspended" && user.status !== "suspended") {
    const reason = banReason || "yasaklandı";
    penaltiesApplied = processVoucheePenalty(userId, reason);
  }

  const updatedUser = updateUser(userId, { status });

  if (!updatedUser) {
    return NextResponse.json(
      { error: "Internal Error", message: "Failed to update user" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    id: updatedUser.id,
    email: updatedUser.email,
    name: updatedUser.name,
    gender: updatedUser.gender,
    mode: updatedUser.mode,
    status: updatedUser.status,
    updatedAt: updatedUser.updated_at,
    vouchPenaltiesApplied: penaltiesApplied,
    message: penaltiesApplied > 0
      ? `Kullanıcı yasaklandı. ${penaltiesApplied} referans veren kullanıcıya ceza uygulandı.`
      : undefined,
  });
}
