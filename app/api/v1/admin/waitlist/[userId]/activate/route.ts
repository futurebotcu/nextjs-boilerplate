import { NextRequest, NextResponse } from "next/server";
import { getUserById } from "@/lib/db";
import { forceActivateUser } from "@/lib/gender-balance";

interface RouteParams {
  params: Promise<{ userId: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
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

  if (user.status !== "waitlisted") {
    return NextResponse.json(
      {
        error: "Bad Request",
        message: `User is not on waitlist. Current status: ${user.status}`,
      },
      { status: 400 }
    );
  }

  const success = forceActivateUser(userId);

  if (!success) {
    return NextResponse.json(
      { error: "Internal Error", message: "Failed to activate user" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      gender: user.gender,
      mode: user.mode,
      status: "active",
    },
    message: "User activated successfully",
  });
}
