import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { calculateEliteScore, getTierName, meetsEntryRequirement, canGiveVouch } from "@/lib/ai-scoring";
import { getRemainingVouchesThisMonth, MAX_VOUCHES_PER_MONTH, VOUCH_BONUS_POINTS } from "@/lib/db";

export async function GET(request: NextRequest) {
  const authResult = requireAuth(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  // Calculate elite score
  const scoreResult = calculateEliteScore(user);
  const tierName = getTierName(scoreResult.totalScore);
  const meetsRequirement = meetsEntryRequirement(scoreResult.totalScore, user.gender);

  // Get vouch capability
  const vouchCapability = canGiveVouch(user.id);
  const remainingVouches = getRemainingVouchesThisMonth(user.id);

  // Format response
  const response = {
    score: {
      total: scoreResult.totalScore,
      base: scoreResult.baseScore,
      tier: tierName,
      isElite: scoreResult.isElite,
      meetsEntryRequirement: meetsRequirement,
      entryThreshold: user.gender === "male" ? 70 : 60,
    },
    categories: {
      visual: {
        score: scoreResult.categories.visual.percentage,
        weight: "40%",
        factors: scoreResult.categories.visual.factors.map((f) => ({
          name: f.name,
          score: f.value,
          maxScore: f.maxValue,
          description: f.description,
        })),
      },
      intellectual: {
        score: scoreResult.categories.intellectual.percentage,
        weight: "30%",
        factors: scoreResult.categories.intellectual.factors.map((f) => ({
          name: f.name,
          score: f.value,
          maxScore: f.maxValue,
          description: f.description,
        })),
      },
      vibe: {
        score: scoreResult.categories.vibe.percentage,
        weight: "30%",
        factors: scoreResult.categories.vibe.factors.map((f) => ({
          name: f.name,
          score: f.value,
          maxScore: f.maxValue,
          description: f.description,
        })),
      },
    },
    vouch: {
      hasActiveVouch: scoreResult.vouch.hasActiveVouch,
      bonus: scoreResult.vouch.vouchBonus,
      penalties: scoreResult.vouch.penaltyPoints,
      voucherName: scoreResult.vouch.voucherName,
      expiresAt: scoreResult.vouch.expiresAt,
      isEligibleForVouch: scoreResult.vouch.isEligibleForVouch,
      canGiveVouch: vouchCapability.canVouch,
      remainingVouchesToGive: remainingVouches,
      maxVouchesPerMonth: MAX_VOUCHES_PER_MONTH,
      vouchBonusPoints: VOUCH_BONUS_POINTS,
    },
    suggestions: scoreResult.suggestions.length > 0
      ? {
          count: scoreResult.suggestions.length,
          items: scoreResult.suggestions.map((s) => ({
            category: s.category,
            priority: s.priority,
            title: s.title,
            description: s.description,
            actionItems: s.actionItems,
            potentialGain: s.potentialGain,
          })),
        }
      : null,
    nextTier: scoreResult.nextTier,
    message: !meetsRequirement
      ? scoreResult.vouch.isEligibleForVouch && !scoreResult.vouch.hasActiveVouch
        ? `Giriş için ${user.gender === "male" ? 70 : 60} puan gerekli. Referans alarak +${VOUCH_BONUS_POINTS} puan kazanabilirsin!`
        : `Giriş için ${user.gender === "male" ? 70 : 60} puan gerekli. ${scoreResult.nextTier?.pointsNeeded || 0} puan daha kazan!`
      : scoreResult.isElite
        ? "Elite statüsündesin! Premium özelliklere erişimin var."
        : `${tierName} seviyesindesin. Profilini geliştirerek üst tier'e çık!`,
  };

  return NextResponse.json(response);
}
