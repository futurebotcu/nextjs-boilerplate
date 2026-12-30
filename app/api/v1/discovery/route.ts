import { NextRequest, NextResponse } from "next/server";
import { getDiscoveryProfiles } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const url = new URL(request.url);

  const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 50);

  // Get discovery profiles based on mode
  // Dating: opposite gender, BFF: same gender
  const profiles = getDiscoveryProfiles(user.id, user.mode, user.gender, limit);

  // Map to safe response format
  const safeProfiles = profiles.map((profile) => ({
    id: profile.id,
    name: profile.name,
    bio: profile.bio,
    photoUrl: profile.photo_url,
    gender: profile.gender,
  }));

  return NextResponse.json({
    profiles: safeProfiles,
    mode: user.mode,
    hasMore: profiles.length === limit,
  });
}
