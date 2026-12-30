import { NextRequest, NextResponse } from "next/server";
import {
  getVouchesGivenByUser,
  getVouchPenaltiesForUser,
  getRemainingVouchesThisMonth,
  getUserById,
  MAX_VOUCHES_PER_MONTH,
  VOUCH_BONUS_POINTS,
  VOUCH_PENALTY_POINTS,
} from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { canGiveVouch, calculateEliteScore } from "@/lib/ai-scoring";

export async function GET(request: NextRequest) {
  const authResult = requireAuth(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  // Get vouches given
  const vouchesGiven = getVouchesGivenByUser(user.id);

  // Get penalties received
  const penalties = getVouchPenaltiesForUser(user.id);

  // Check vouch capability
  const canGive = canGiveVouch(user.id);
  const remaining = getRemainingVouchesThisMonth(user.id);

  // Enrich vouches with vouchee info
  const enrichedVouches = vouchesGiven.map((vouch) => {
    const vouchee = getUserById(vouch.vouchee_id);
    const voucheeScore = vouchee ? calculateEliteScore(vouchee) : null;

    return {
      id: vouch.id,
      status: vouch.status,
      vouchee: vouchee
        ? {
            id: vouchee.id,
            name: vouchee.name,
            photoUrl: vouchee.photo_url,
            currentStatus: vouchee.status,
            currentScore: voucheeScore?.totalScore,
          }
        : null,
      scoreAtTime: vouch.vouchee_score_at_time,
      bonusGiven: vouch.status === "active" ? VOUCH_BONUS_POINTS : 0,
      createdAt: vouch.created_at,
      expiresAt: vouch.expires_at,
      revokedAt: vouch.revoked_at,
      revokeReason: vouch.revoke_reason,
    };
  });

  // Separate by status
  const active = enrichedVouches.filter((v) => v.status === "active");
  const expired = enrichedVouches.filter((v) => v.status === "expired");
  const revoked = enrichedVouches.filter((v) => v.status === "revoked");

  // Enrich penalties
  const enrichedPenalties = penalties.map((penalty) => {
    const vouchee = getUserById(penalty.vouchee_id);
    return {
      id: penalty.id,
      vouchee: vouchee
        ? {
            id: vouchee.id,
            name: vouchee.name,
          }
        : null,
      penaltyPoints: penalty.penalty_points,
      reason: penalty.reason,
      createdAt: penalty.created_at,
    };
  });

  const totalPenaltyPoints = penalties.reduce((sum, p) => sum + p.penalty_points, 0);

  return NextResponse.json({
    canGiveVouch: canGive.canVouch,
    reason: canGive.reason,
    remainingThisMonth: remaining,
    maxPerMonth: MAX_VOUCHES_PER_MONTH,
    vouchesGiven: {
      total: vouchesGiven.length,
      active: active.length,
      expired: expired.length,
      revoked: revoked.length,
      list: enrichedVouches,
    },
    grouped: {
      active,
      expired,
      revoked,
    },
    penalties: {
      total: penalties.length,
      totalPoints: totalPenaltyPoints,
      list: enrichedPenalties,
    },
    warning: totalPenaltyPoints > 0
      ? `Referans verdiğiniz kullanıcıların davranışları nedeniyle ${totalPenaltyPoints} puan ceza aldınız.`
      : null,
  });
}
