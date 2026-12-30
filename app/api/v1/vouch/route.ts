import { NextRequest, NextResponse } from "next/server";
import {
  createVouch,
  getUserById,
  hasExistingVouch,
  getRemainingVouchesThisMonth,
  VOUCH_BONUS_POINTS,
  MAX_VOUCHES_PER_MONTH,
} from "@/lib/db";
import { requireActiveUser, generateId } from "@/lib/auth";
import { parseJsonBody } from "@/lib/validation";
import { calculateEliteScore, canGiveVouch, canReceiveVouch } from "@/lib/ai-scoring";

export async function POST(request: NextRequest) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const voucher = authResult.user;

  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  const { voucheeId } = body;

  if (!voucheeId || typeof voucheeId !== "string") {
    return NextResponse.json(
      { error: "Bad Request", message: "voucheeId alanı gerekli" },
      { status: 400 }
    );
  }

  // Cannot vouch yourself
  if (voucheeId === voucher.id) {
    return NextResponse.json(
      { error: "Bad Request", message: "Kendinize referans veremezsiniz" },
      { status: 400 }
    );
  }

  // Check if voucher can give vouch
  const canGive = canGiveVouch(voucher.id);
  if (!canGive.canVouch) {
    return NextResponse.json(
      {
        error: "Forbidden",
        message: canGive.reason,
        remainingVouches: canGive.remaining,
      },
      { status: 403 }
    );
  }

  // Check if vouchee exists
  const vouchee = getUserById(voucheeId);
  if (!vouchee) {
    return NextResponse.json(
      { error: "Not Found", message: "Kullanıcı bulunamadı" },
      { status: 404 }
    );
  }

  // Check if vouchee can receive vouch
  const canReceive = canReceiveVouch(voucheeId);
  if (!canReceive.canReceive) {
    return NextResponse.json(
      { error: "Bad Request", message: canReceive.reason },
      { status: 400 }
    );
  }

  // Check if already vouched
  if (hasExistingVouch(voucher.id, voucheeId)) {
    return NextResponse.json(
      { error: "Conflict", message: "Bu kullanıcıya daha önce referans verdiniz" },
      { status: 409 }
    );
  }

  // Get scores at time of vouch
  const voucherScore = calculateEliteScore(voucher);
  const voucheeScore = calculateEliteScore(vouchee);

  // Create vouch
  const vouch = createVouch({
    id: generateId(),
    voucher_id: voucher.id,
    vouchee_id: voucheeId,
    voucher_score_at_time: voucherScore.baseScore,
    vouchee_score_at_time: voucheeScore.baseScore,
    created_at: new Date().toISOString(),
  });

  const remaining = getRemainingVouchesThisMonth(voucher.id);

  return NextResponse.json({
    success: true,
    vouch: {
      id: vouch.id,
      vouchee: {
        id: vouchee.id,
        name: vouchee.name,
        scoreBeforeVouch: voucheeScore.baseScore,
        scoreAfterVouch: voucheeScore.baseScore + VOUCH_BONUS_POINTS,
      },
      expiresAt: vouch.expires_at,
    },
    remainingVouchesThisMonth: remaining,
    message: `${vouchee.name} için referans verildi. Skoru +${VOUCH_BONUS_POINTS} puan arttı!`,
    warning: "Dikkat: Referans verdiğiniz kullanıcı yasaklanırsa puanınız düşecektir.",
  }, { status: 201 });
}

export async function GET(request: NextRequest) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  // Get user's vouch capability
  const canGive = canGiveVouch(user.id);
  const remaining = getRemainingVouchesThisMonth(user.id);

  return NextResponse.json({
    canGiveVouch: canGive.canVouch,
    reason: canGive.reason,
    remainingVouchesThisMonth: remaining,
    maxVouchesPerMonth: MAX_VOUCHES_PER_MONTH,
    vouchBonusPoints: VOUCH_BONUS_POINTS,
    eligibilityRequirements: {
      minimumScoreToVouch: 70,
      voucheeScoreRange: "50-69",
    },
  });
}
