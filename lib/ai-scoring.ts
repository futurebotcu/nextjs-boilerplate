import {
  User,
  getDb,
  getActiveVouchForUser,
  getTotalPenaltyPoints,
  getDisciplineEvents,
  VOUCH_BONUS_POINTS,
  VOUCH_PENALTY_POINTS,
  MEETUP_NO_SHOW_SCORE_PENALTY_PERCENT,
} from "./db";

// Score weights
const WEIGHTS = {
  visual: 0.4,      // %40 - Photos, presentation
  intellectual: 0.3, // %30 - Bio quality, interests
  vibe: 0.3,        // %30 - Activity, engagement
};

// Thresholds
const ELITE_THRESHOLD = 70;
const CATEGORY_LOW_THRESHOLD = 50;
const VOUCH_MIN_SCORE = 50;  // Minimum score to be eligible for vouch
const VOUCH_MAX_SCORE = 70;  // Maximum score where vouch is needed

export interface CategoryScore {
  score: number;
  maxScore: number;
  percentage: number;
  factors: ScoreFactor[];
}

export interface ScoreFactor {
  name: string;
  value: number;
  maxValue: number;
  description: string;
}

export interface ImprovementSuggestion {
  category: "visual" | "intellectual" | "vibe";
  priority: "high" | "medium" | "low";
  title: string;
  description: string;
  actionItems: string[];
  potentialGain: number;
}

export interface VouchInfo {
  hasActiveVouch: boolean;
  vouchBonus: number;
  voucherId: string | null;
  voucherName: string | null;
  expiresAt: string | null;
  isEligibleForVouch: boolean;
  penaltyPoints: number;
}

export interface DisciplinePenalty {
  meetupNoShowCount: number;
  meetupNoShowPenalty: number;
  totalDisciplinePenalty: number;
}

export interface EliteScoreResult {
  totalScore: number;
  baseScore: number;
  isElite: boolean;
  categories: {
    visual: CategoryScore;
    intellectual: CategoryScore;
    vibe: CategoryScore;
  };
  vouch: VouchInfo;
  discipline: DisciplinePenalty;
  suggestions: ImprovementSuggestion[];
  nextTier: {
    name: string;
    requiredScore: number;
    pointsNeeded: number;
  } | null;
}

/**
 * Calculate Visual Score (40% weight)
 * Based on: profile photo, photo quality, completeness
 */
function calculateVisualScore(user: User): CategoryScore {
  const factors: ScoreFactor[] = [];
  let totalScore = 0;
  const maxScore = 100;

  // Factor 1: Has profile photo (0-40 points)
  const hasPhoto = user.photo_url && user.photo_url.length > 0;
  factors.push({
    name: "profile_photo",
    value: hasPhoto ? 40 : 0,
    maxValue: 40,
    description: hasPhoto ? "Profil fotoğrafı mevcut" : "Profil fotoğrafı eksik",
  });
  totalScore += hasPhoto ? 40 : 0;

  // Factor 2: Photo URL quality indicator (0-30 points)
  // In production, this would analyze actual image quality
  const photoQuality = hasPhoto ? 30 : 0;
  factors.push({
    name: "photo_quality",
    value: photoQuality,
    maxValue: 30,
    description: hasPhoto ? "Fotoğraf kalitesi değerlendirildi" : "Fotoğraf kalitesi değerlendirilemedi",
  });
  totalScore += photoQuality;

  // Factor 3: Profile completeness visual aspects (0-30 points)
  const hasName = user.name && user.name.length >= 2;
  const completeness = hasName ? 30 : 15;
  factors.push({
    name: "visual_completeness",
    value: completeness,
    maxValue: 30,
    description: "Profil görsel tamamlanma oranı",
  });
  totalScore += completeness;

  return {
    score: totalScore,
    maxScore,
    percentage: Math.round((totalScore / maxScore) * 100),
    factors,
  };
}

/**
 * Calculate Intellectual Score (30% weight)
 * Based on: bio quality, interests, content depth
 */
function calculateIntellectualScore(user: User): CategoryScore {
  const factors: ScoreFactor[] = [];
  let totalScore = 0;
  const maxScore = 100;

  // Factor 1: Bio presence and length (0-40 points)
  const bioLength = user.bio?.length || 0;
  let bioScore = 0;
  if (bioLength === 0) {
    bioScore = 0;
  } else if (bioLength < 20) {
    bioScore = 10;
  } else if (bioLength < 50) {
    bioScore = 20;
  } else if (bioLength < 100) {
    bioScore = 30;
  } else {
    bioScore = 40;
  }
  factors.push({
    name: "bio_quality",
    value: bioScore,
    maxValue: 40,
    description: bioLength === 0
      ? "Bio yazılmamış"
      : `Bio ${bioLength} karakter (${bioLength < 50 ? "kısa" : bioLength < 100 ? "orta" : "detaylı"})`,
  });
  totalScore += bioScore;

  // Factor 2: Bio content quality (0-30 points)
  // Check for meaningful content indicators
  const bio = user.bio || "";
  const hasInterests = /seviyorum|ilgi|hobi|merak|tutkum/i.test(bio);
  const hasProfession = /çalışıyorum|mühendis|doktor|öğretmen|tasarımcı|yönetici/i.test(bio);
  const hasPersonality = /eğlenceli|sakin|enerjik|meraklı|yaratıcı/i.test(bio);

  let contentScore = 0;
  if (hasInterests) contentScore += 10;
  if (hasProfession) contentScore += 10;
  if (hasPersonality) contentScore += 10;

  factors.push({
    name: "bio_content",
    value: contentScore,
    maxValue: 30,
    description: contentScore === 0
      ? "Bio içerik zenginliği düşük"
      : "Bio ilgi alanları ve kişilik içeriyor",
  });
  totalScore += contentScore;

  // Factor 3: Profile depth (0-30 points)
  const profileDepth = (user.name.length > 3 ? 15 : 10) + (bioLength > 0 ? 15 : 0);
  factors.push({
    name: "profile_depth",
    value: profileDepth,
    maxValue: 30,
    description: "Profil derinliği ve detay seviyesi",
  });
  totalScore += profileDepth;

  return {
    score: totalScore,
    maxScore,
    percentage: Math.round((totalScore / maxScore) * 100),
    factors,
  };
}

/**
 * Calculate Vibe Score (30% weight)
 * Based on: activity, engagement, responsiveness
 */
function calculateVibeScore(userId: string): CategoryScore {
  const db = getDb();
  const factors: ScoreFactor[] = [];
  let totalScore = 0;
  const maxScore = 100;

  // Factor 1: Post activity (0-35 points)
  const postCount = db.prepare(
    "SELECT COUNT(*) as count FROM posts WHERE user_id = ?"
  ).get(userId) as { count: number };

  let postScore = Math.min(postCount.count * 7, 35);
  factors.push({
    name: "post_activity",
    value: postScore,
    maxValue: 35,
    description: `${postCount.count} post paylaşıldı`,
  });
  totalScore += postScore;

  // Factor 2: Match engagement (0-35 points)
  const matchCount = db.prepare(
    "SELECT COUNT(*) as count FROM matches WHERE user1_id = ? OR user2_id = ?"
  ).get(userId, userId) as { count: number };

  let matchScore = Math.min(matchCount.count * 7, 35);
  factors.push({
    name: "match_engagement",
    value: matchScore,
    maxValue: 35,
    description: `${matchCount.count} eşleşme`,
  });
  totalScore += matchScore;

  // Factor 3: Swipe activity (0-30 points)
  const swipeCount = db.prepare(
    "SELECT COUNT(*) as count FROM swipes WHERE swiper_id = ?"
  ).get(userId) as { count: number };

  let swipeScore = Math.min(swipeCount.count * 3, 30);
  factors.push({
    name: "swipe_activity",
    value: swipeScore,
    maxValue: 30,
    description: `${swipeCount.count} keşif aktivitesi`,
  });
  totalScore += swipeScore;

  return {
    score: totalScore,
    maxScore,
    percentage: Math.round((totalScore / maxScore) * 100),
    factors,
  };
}

/**
 * Generate improvement suggestions based on scores
 */
function generateSuggestions(
  visual: CategoryScore,
  intellectual: CategoryScore,
  vibe: CategoryScore
): ImprovementSuggestion[] {
  const suggestions: ImprovementSuggestion[] = [];

  // Visual suggestions
  if (visual.percentage < CATEGORY_LOW_THRESHOLD) {
    const photoFactor = visual.factors.find(f => f.name === "profile_photo");
    if (photoFactor && photoFactor.value === 0) {
      suggestions.push({
        category: "visual",
        priority: "high",
        title: "Profil Fotoğrafı Ekle",
        description: "Profil fotoğrafı olmadan eşleşme şansın çok düşük. Yüzünün net göründüğü, kaliteli bir fotoğraf ekle.",
        actionItems: [
          "Doğal ışıkta çekilmiş bir fotoğraf kullan",
          "Yüzün net görünsün, güneş gözlüğü veya maske olmasın",
          "Gülümseyen bir fotoğraf tercih et",
          "Arka planın düzenli ve dikkat dağıtıcı olmasın",
        ],
        potentialGain: 25,
      });
    } else {
      suggestions.push({
        category: "visual",
        priority: "medium",
        title: "Fotoğraf Kaliteni Artır",
        description: "Daha profesyonel ve çekici fotoğraflar profilini öne çıkarır.",
        actionItems: [
          "Farklı açılardan fotoğraflar ekle",
          "Hobilerini gösteren fotoğraflar paylaş",
          "Bulanık veya karanlık fotoğrafları değiştir",
        ],
        potentialGain: 15,
      });
    }
  }

  // Intellectual suggestions
  if (intellectual.percentage < CATEGORY_LOW_THRESHOLD) {
    const bioFactor = intellectual.factors.find(f => f.name === "bio_quality");
    if (bioFactor && bioFactor.value < 20) {
      suggestions.push({
        category: "intellectual",
        priority: "high",
        title: "Bio'nu Zenginleştir",
        description: "İlgi çekici bir bio, doğru eşleşmeleri çeker. Kendini tanıt ve ne aradığını anlat.",
        actionItems: [
          "En az 100 karakter yaz",
          "Hobileriniden ve ilgi alanlarından bahset",
          "Mesleğin veya tutkundan söz et",
          "Biraz mizah eklemeyi dene",
          "Ne tür biri aradığını belirt",
        ],
        potentialGain: 20,
      });
    } else {
      suggestions.push({
        category: "intellectual",
        priority: "medium",
        title: "Bio İçeriğini Derinleştir",
        description: "Bio'na kişiliğini yansıtan detaylar ekle.",
        actionItems: [
          "Favori kitap/film/müziklerinden bahset",
          "Hayat felsefeni paylaş",
          "Eğlenceli bir anekdot ekle",
        ],
        potentialGain: 10,
      });
    }
  }

  // Vibe suggestions
  if (vibe.percentage < CATEGORY_LOW_THRESHOLD) {
    suggestions.push({
      category: "vibe",
      priority: "medium",
      title: "Daha Aktif Ol",
      description: "Uygulama içi aktiviten eşleşme algoritmasını etkiler.",
      actionItems: [
        "Günlük postunu paylaşmayı unutma",
        "Keşfet bölümünde aktif ol",
        "Beğendiğin profillere like at",
        "Eşleşmelerinle görüntülü görüşme planla",
      ],
      potentialGain: 15,
    });
  }

  // Sort by priority and potential gain
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  suggestions.sort((a, b) => {
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (priorityDiff !== 0) return priorityDiff;
    return b.potentialGain - a.potentialGain;
  });

  return suggestions;
}

/**
 * Calculate discipline-related penalties
 */
function calculateDisciplinePenalty(userId: string, baseScore: number): DisciplinePenalty {
  const events = getDisciplineEvents(userId);

  // Count meetup no-shows
  const meetupNoShowCount = events.filter(e => e.event_type === "meetup_no_show").length;

  // Each no-show reduces score by MEETUP_NO_SHOW_SCORE_PENALTY_PERCENT
  const meetupNoShowPenalty = Math.round(baseScore * (meetupNoShowCount * MEETUP_NO_SHOW_SCORE_PENALTY_PERCENT / 100));

  return {
    meetupNoShowCount,
    meetupNoShowPenalty,
    totalDisciplinePenalty: meetupNoShowPenalty,
  };
}

/**
 * Calculate complete Elite Score for a user
 */
export function calculateEliteScore(user: User): EliteScoreResult {
  const visual = calculateVisualScore(user);
  const intellectual = calculateIntellectualScore(user);
  const vibe = calculateVibeScore(user.id);

  // Calculate weighted base score (without vouch bonus)
  const baseScore = Math.round(
    visual.percentage * WEIGHTS.visual +
    intellectual.percentage * WEIGHTS.intellectual +
    vibe.percentage * WEIGHTS.vibe
  );

  // Calculate vouch info
  const vouchInfo = calculateVouchInfo(user.id, baseScore);

  // Calculate discipline penalties
  const disciplinePenalty = calculateDisciplinePenalty(user.id, baseScore);

  // Apply vouch bonus and all penalties
  let totalScore = baseScore + vouchInfo.vouchBonus - vouchInfo.penaltyPoints - disciplinePenalty.totalDisciplinePenalty;
  totalScore = Math.max(0, Math.min(100, totalScore)); // Clamp to 0-100

  const isElite = totalScore >= ELITE_THRESHOLD;

  // Generate suggestions for improvement
  const suggestions = generateSuggestions(visual, intellectual, vibe);

  // Add vouch suggestion if eligible but doesn't have one
  if (vouchInfo.isEligibleForVouch && !vouchInfo.hasActiveVouch) {
    suggestions.push({
      category: "vibe",
      priority: "high",
      title: "Referans Al",
      description: `Skorun ${baseScore} puan. Elite olmak için ${ELITE_THRESHOLD - baseScore} puan daha gerekiyor. Mevcut bir üyeden referans alarak +${VOUCH_BONUS_POINTS} puan kazanabilirsin!`,
      actionItems: [
        "Tanis'te tanıdığın birinden referans iste",
        "Referans veren kişi ayda sadece 2 hak verebilir",
        "Referans 30 gün geçerli",
        "Davranış kurallarına uy - referans verenin puanı da senin davranışına bağlı",
      ],
      potentialGain: VOUCH_BONUS_POINTS,
    });
  }

  // Determine next tier (based on total score including bonuses)
  let nextTier = null;
  if (totalScore < 50) {
    nextTier = { name: "Bronze", requiredScore: 50, pointsNeeded: 50 - totalScore };
  } else if (totalScore < 70) {
    nextTier = { name: "Silver", requiredScore: 70, pointsNeeded: 70 - totalScore };
  } else if (totalScore < 85) {
    nextTier = { name: "Gold", requiredScore: 85, pointsNeeded: 85 - totalScore };
  } else if (totalScore < 95) {
    nextTier = { name: "Platinum", requiredScore: 95, pointsNeeded: 95 - totalScore };
  }

  return {
    totalScore,
    baseScore,
    isElite,
    categories: {
      visual,
      intellectual,
      vibe,
    },
    vouch: vouchInfo,
    discipline: disciplinePenalty,
    suggestions,
    nextTier,
  };
}

/**
 * Calculate vouch-related information for a user
 */
function calculateVouchInfo(userId: string, baseScore: number): VouchInfo {
  const db = getDb();

  // Check if user is eligible for vouch (score between 50-70)
  const isEligibleForVouch = baseScore >= VOUCH_MIN_SCORE && baseScore < VOUCH_MAX_SCORE;

  // Get active vouch
  const activeVouch = getActiveVouchForUser(userId);

  // Get penalty points (from vouching for banned users)
  const penaltyPoints = getTotalPenaltyPoints(userId);

  // Calculate vouch bonus (only applies if eligible and has active vouch)
  let vouchBonus = 0;
  let voucherId: string | null = null;
  let voucherName: string | null = null;
  let expiresAt: string | null = null;

  if (activeVouch && isEligibleForVouch) {
    vouchBonus = VOUCH_BONUS_POINTS;
    voucherId = activeVouch.voucher_id;
    expiresAt = activeVouch.expires_at;

    // Get voucher name
    const voucher = db.prepare("SELECT name FROM users WHERE id = ?").get(voucherId) as { name: string } | undefined;
    voucherName = voucher?.name || null;
  }

  return {
    hasActiveVouch: !!activeVouch,
    vouchBonus,
    voucherId,
    voucherName,
    expiresAt,
    isEligibleForVouch,
    penaltyPoints,
  };
}

/**
 * Get tier name based on score
 */
export function getTierName(score: number): string {
  if (score >= 95) return "Diamond";
  if (score >= 85) return "Platinum";
  if (score >= 70) return "Gold";
  if (score >= 50) return "Silver";
  return "Bronze";
}

/**
 * Check if user meets minimum score for entry
 */
export function meetsEntryRequirement(score: number, gender: "male" | "female"): boolean {
  // Males need 70, females need 60 (as discussed in plan)
  const threshold = gender === "male" ? 70 : 60;
  return score >= threshold;
}

/**
 * Calculate bonus points from referrals/vouches
 */
export function calculateVouchBonus(userId: string): number {
  const activeVouch = getActiveVouchForUser(userId);
  if (!activeVouch) return 0;

  // Get user's base score to check eligibility
  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as User | undefined;
  if (!user) return 0;

  // Temporarily calculate base score without vouch
  const visual = calculateVisualScore(user);
  const intellectual = calculateIntellectualScore(user);
  const vibe = calculateVibeScore(userId);

  const baseScore = Math.round(
    visual.percentage * WEIGHTS.visual +
    intellectual.percentage * WEIGHTS.intellectual +
    vibe.percentage * WEIGHTS.vibe
  );

  // Only apply bonus if score is in eligible range (50-70)
  if (baseScore >= VOUCH_MIN_SCORE && baseScore < VOUCH_MAX_SCORE) {
    return VOUCH_BONUS_POINTS;
  }

  return 0;
}

/**
 * Check if a user can give vouches
 */
export function canGiveVouch(voucherId: string): { canVouch: boolean; reason?: string; remaining: number } {
  const db = getDb();

  // Get voucher's score - must be elite (70+) to vouch
  const voucher = db.prepare("SELECT * FROM users WHERE id = ?").get(voucherId) as User | undefined;
  if (!voucher) {
    return { canVouch: false, reason: "Kullanıcı bulunamadı", remaining: 0 };
  }

  if (voucher.status !== "active") {
    return { canVouch: false, reason: "Hesabınız aktif değil", remaining: 0 };
  }

  // Calculate voucher's score
  const scoreResult = calculateEliteScore(voucher);

  if (scoreResult.baseScore < ELITE_THRESHOLD) {
    return {
      canVouch: false,
      reason: `Referans vermek için en az ${ELITE_THRESHOLD} puana sahip olmalısınız (mevcut: ${scoreResult.baseScore})`,
      remaining: 0,
    };
  }

  // Check monthly limit
  const { getRemainingVouchesThisMonth } = require("./db");
  const remaining = getRemainingVouchesThisMonth(voucherId);

  if (remaining <= 0) {
    return { canVouch: false, reason: "Bu ay için referans hakkınız kalmadı", remaining: 0 };
  }

  return { canVouch: true, remaining };
}

/**
 * Check if a user can receive a vouch
 */
export function canReceiveVouch(voucheeId: string): { canReceive: boolean; reason?: string } {
  const db = getDb();

  const vouchee = db.prepare("SELECT * FROM users WHERE id = ?").get(voucheeId) as User | undefined;
  if (!vouchee) {
    return { canReceive: false, reason: "Kullanıcı bulunamadı" };
  }

  // Calculate vouchee's base score
  const visual = calculateVisualScore(vouchee);
  const intellectual = calculateIntellectualScore(vouchee);
  const vibe = calculateVibeScore(voucheeId);

  const baseScore = Math.round(
    visual.percentage * WEIGHTS.visual +
    intellectual.percentage * WEIGHTS.intellectual +
    vibe.percentage * WEIGHTS.vibe
  );

  if (baseScore < VOUCH_MIN_SCORE) {
    return {
      canReceive: false,
      reason: `Referans almak için en az ${VOUCH_MIN_SCORE} puana sahip olmalısınız (mevcut: ${baseScore})`,
    };
  }

  if (baseScore >= VOUCH_MAX_SCORE) {
    return {
      canReceive: false,
      reason: `Skorunuz zaten ${baseScore}. Referansa ihtiyacınız yok!`,
    };
  }

  // Check if already has active vouch
  const activeVouch = getActiveVouchForUser(voucheeId);
  if (activeVouch) {
    return { canReceive: false, reason: "Zaten aktif bir referansınız var" };
  }

  return { canReceive: true };
}

export { VOUCH_MIN_SCORE, VOUCH_MAX_SCORE };
