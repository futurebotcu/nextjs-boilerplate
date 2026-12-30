import { NextRequest, NextResponse } from "next/server";
import { getGenderRatioStats } from "@/lib/gender-balance";

// Admin routes are protected by middleware (Basic Auth)
// This route is under /api/admin which triggers the middleware

export async function GET(request: NextRequest) {
  const stats = getGenderRatioStats();

  return NextResponse.json({
    dating: {
      maleCount: stats.dating.maleCount,
      femaleCount: stats.dating.femaleCount,
      ratio: stats.dating.ratio === Infinity ? "N/A" : stats.dating.ratio.toFixed(2),
      balanced: stats.dating.balanced,
      total: stats.dating.maleCount + stats.dating.femaleCount,
    },
    bff: {
      maleCount: stats.bff.maleCount,
      femaleCount: stats.bff.femaleCount,
      ratio: stats.bff.ratio === Infinity ? "N/A" : stats.bff.ratio.toFixed(2),
      balanced: stats.bff.balanced,
      total: stats.bff.maleCount + stats.bff.femaleCount,
    },
    timestamp: new Date().toISOString(),
  });
}
