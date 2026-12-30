import { NextRequest, NextResponse } from "next/server";
import {
  getActiveVouchForUser,
  getVouchesReceivedByUser,
  getUserById,
  VOUCH_BONUS_POINTS,
} from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { calculateEliteScore, canReceiveVouch } from "@/lib/ai-scoring";

export async function GET(request: NextRequest) {
  const authResult = requireAuth(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  // Get active vouch
  const activeVouch = getActiveVouchForUser(user.id);

  // Get all vouches received
  const allVouches = getVouchesReceivedByUser(user.id);

  // Check if can receive new vouch
  const canReceive = canReceiveVouch(user.id);

  // Get user's score info
  const scoreResult = calculateEliteScore(user);

  // Enrich active vouch with voucher info
  let activeVouchInfo = null;
  if (activeVouch) {
    const voucher = getUserById(activeVouch.voucher_id);
    activeVouchInfo = {
      id: activeVouch.id,
      voucher: voucher
        ? {
            id: voucher.id,
            name: voucher.name,
            photoUrl: voucher.photo_url,
          }
        : null,
      bonusPoints: VOUCH_BONUS_POINTS,
      createdAt: activeVouch.created_at,
      expiresAt: activeVouch.expires_at,
      daysRemaining: Math.ceil(
        (new Date(activeVouch.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      ),
    };
  }

  // Enrich history
  const vouchHistory = allVouches.map((vouch) => {
    const voucher = getUserById(vouch.voucher_id);
    return {
      id: vouch.id,
      status: vouch.status,
      voucher: voucher
        ? {
            id: voucher.id,
            name: voucher.name,
          }
        : null,
      bonusApplied: vouch.status === "active" ? VOUCH_BONUS_POINTS : 0,
      createdAt: vouch.created_at,
      expiresAt: vouch.expires_at,
      revokedAt: vouch.revoked_at,
      revokeReason: vouch.revoke_reason,
    };
  });

  return NextResponse.json({
    hasActiveVouch: !!activeVouch,
    activeVouch: activeVouchInfo,
    canReceiveNewVouch: canReceive.canReceive,
    canReceiveReason: canReceive.reason,
    score: {
      base: scoreResult.baseScore,
      vouchBonus: scoreResult.vouch.vouchBonus,
      penalties: scoreResult.vouch.penaltyPoints,
      total: scoreResult.totalScore,
      isEligibleForVouch: scoreResult.vouch.isEligibleForVouch,
    },
    history: vouchHistory,
  });
}
