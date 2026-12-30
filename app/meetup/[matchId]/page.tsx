"use client";

/**
 * GPS Check-in / Physical Meetup Page
 *
 * The prestige confirmation for real-world meetings.
 *
 * Features:
 * - Luxury GPS check-in button
 * - Distance to partner display
 * - 5-day deadline countdown
 * - Meetup completion celebration
 * - Badge rewards
 */

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useRequireAuth } from "@/lib/context";

interface CheckinStatus {
  matchId: string;
  meetupCompleted: boolean;
  meetup?: {
    completedAt: string;
    location: { latitude: number; longitude: number };
  };
  physicalMeetupDeadline?: {
    deadline: string;
    remainingHours: number;
    remainingDays: number;
    isExpired: boolean;
    warningLevel: "normal" | "warning" | "critical";
  };
  myCheckin?: {
    checkedInAt: string;
    isValid: boolean;
    expiresIn: number;
  };
  partnerCheckin: {
    checkedIn: boolean;
    isValid?: boolean;
    name?: string;
  };
  distance?: {
    meters: number;
    withinProximity: boolean;
  };
  requirements: {
    proximityMeters: number;
    checkinExpiryMinutes: number;
    meetupDeadlineHours: number;
  };
  canComplete: boolean;
}

interface CheckinResponse {
  success: boolean;
  meetupCompleted: boolean;
  checkin?: {
    id: string;
    checkedInAt: string;
    expiresIn: number;
  };
  meetup?: {
    id: string;
    completedAt: string;
    location: { latitude: number; longitude: number };
  };
  badge?: {
    name: string;
    description: string;
    icon: string;
  };
  partner: {
    name?: string;
    checkedIn: boolean;
  };
  distance?: {
    meters: number;
    withinProximity: boolean;
    message: string;
  };
  message: string;
}

// ============ Sub-Components ============

function DeadlineCounter({ deadline }: {
  deadline: CheckinStatus["physicalMeetupDeadline"];
}) {
  if (!deadline) return null;

  const { remainingDays, remainingHours, warningLevel, isExpired } = deadline;

  if (isExpired) {
    return (
      <div className="text-center p-4 rounded-xl bg-red-500/10 border border-red-500/30">
        <p className="text-red-400 font-medium">Süre Doldu</p>
        <p className="text-red-300/60 text-sm mt-1">Buluşma süresi geçti</p>
      </div>
    );
  }

  return (
    <div className={`
      text-center p-4 rounded-xl border
      ${warningLevel === "critical" ? "bg-red-500/10 border-red-500/30" :
        warningLevel === "warning" ? "bg-amber-500/10 border-amber-500/30" :
        "bg-zinc-800/50 border-zinc-700/50"
      }
    `}>
      <div className="flex items-center justify-center gap-2 mb-2">
        <svg className={`w-5 h-5 ${
          warningLevel === "critical" ? "text-red-400" :
          warningLevel === "warning" ? "text-amber-400" :
          "text-zinc-400"
        }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className={`text-sm uppercase tracking-wider ${
          warningLevel === "critical" ? "text-red-400" :
          warningLevel === "warning" ? "text-amber-400" :
          "text-zinc-400"
        }`}>
          Buluşma Süresi
        </span>
      </div>

      <div className={`text-3xl font-light ${
        warningLevel === "critical" ? "text-red-300" :
        warningLevel === "warning" ? "text-amber-300" :
        "text-zinc-200"
      }`}>
        {remainingDays > 0 ? (
          <>{remainingDays} gün {remainingHours % 24} saat</>
        ) : (
          <>{remainingHours} saat</>
        )}
      </div>

      <p className="text-xs text-zinc-500 mt-2">
        {warningLevel === "critical" ? "Acele edin!" :
         warningLevel === "warning" ? "Buluşmayı planla" :
         "Kalan süre"}
      </p>
    </div>
  );
}

function DistanceDisplay({ distance, partnerName }: {
  distance: CheckinStatus["distance"];
  partnerName: string;
}) {
  if (!distance) return null;

  const { meters, withinProximity } = distance;

  return (
    <div className={`
      text-center p-6 rounded-2xl border
      ${withinProximity
        ? "bg-emerald-500/10 border-emerald-500/30"
        : "bg-zinc-800/50 border-zinc-700/50"
      }
    `}>
      <div className="flex items-center justify-center gap-3 mb-3">
        {withinProximity ? (
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        ) : (
          <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
        )}
        <span className="text-zinc-400">{partnerName}</span>
      </div>

      <div className={`text-4xl font-light ${
        withinProximity ? "text-emerald-300" : "text-zinc-200"
      }`}>
        {meters < 1000 ? `${meters}m` : `${(meters / 1000).toFixed(1)}km`}
      </div>

      <p className={`text-sm mt-2 ${
        withinProximity ? "text-emerald-400/70" : "text-zinc-500"
      }`}>
        {withinProximity ? "Birbirinize yeterince yakınsınız!" : "50m içine yaklaşın"}
      </p>
    </div>
  );
}

function PrestigeCheckinButton({
  onCheckin,
  loading,
  disabled,
  hasCheckedIn,
  partnerCheckedIn,
  partnerName,
}: {
  onCheckin: () => void;
  loading: boolean;
  disabled: boolean;
  hasCheckedIn: boolean;
  partnerCheckedIn: boolean;
  partnerName: string;
}) {
  return (
    <div className="relative">
      {/* Outer glow */}
      <div className={`
        absolute inset-0 rounded-3xl blur-xl transition-colors duration-500
        ${hasCheckedIn
          ? "bg-emerald-500/20"
          : "bg-amber-400/20"
        }
      `} />

      {/* Button */}
      <button
        onClick={onCheckin}
        disabled={disabled || loading}
        className={`
          relative w-full p-8 rounded-3xl
          transition-all duration-500 transform
          ${disabled ? "opacity-50 cursor-not-allowed" : "hover:scale-[1.02] active:scale-[0.98]"}
          ${hasCheckedIn
            ? "bg-gradient-to-br from-emerald-600/90 to-emerald-700/90 border border-emerald-500/30"
            : "bg-gradient-to-br from-amber-500/90 to-amber-600/90 border border-amber-400/30"
          }
        `}
      >
        {/* Inner content */}
        <div className="flex flex-col items-center">
          {/* Icon */}
          <div className={`
            w-20 h-20 rounded-full flex items-center justify-center mb-4
            ${hasCheckedIn
              ? "bg-emerald-400/20"
              : "bg-white/10"
            }
          `}>
            {loading ? (
              <div className="w-8 h-8 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            ) : hasCheckedIn ? (
              <svg className="w-10 h-10 text-emerald-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            )}
          </div>

          {/* Text */}
          <h3 className={`text-2xl font-medium mb-2 ${
            hasCheckedIn ? "text-emerald-100" : "text-white"
          }`}>
            {hasCheckedIn ? "Check-in Yapıldı" : "Prestij Onayı"}
          </h3>

          <p className={`text-sm ${
            hasCheckedIn ? "text-emerald-200/70" : "text-white/70"
          }`}>
            {hasCheckedIn
              ? partnerCheckedIn
                ? `${partnerName} de check-in yaptı!`
                : `${partnerName}'in check-in yapması bekleniyor`
              : "Konumunuzu doğrulayın"
            }
          </p>
        </div>

        {/* Shimmer effect */}
        {!hasCheckedIn && !disabled && (
          <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
            <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          </div>
        )}
      </button>

      {/* Status indicators */}
      <div className="flex justify-center gap-4 mt-4">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${hasCheckedIn ? "bg-emerald-500" : "bg-zinc-600"}`} />
          <span className="text-xs text-zinc-500">Sen</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${partnerCheckedIn ? "bg-emerald-500" : "bg-zinc-600"}`} />
          <span className="text-xs text-zinc-500">{partnerName}</span>
        </div>
      </div>
    </div>
  );
}

function MeetupCompletedCelebration({
  partnerName,
  badge,
  onContinue,
}: {
  partnerName: string;
  badge?: { name: string; description: string };
  onContinue: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden">
      {/* Confetti effect */}
      <div className="absolute inset-0">
        {[...Array(30)].map((_, i) => (
          <div
            key={i}
            className="absolute w-3 h-3 animate-confetti"
            style={{
              left: `${Math.random() * 100}%`,
              backgroundColor: ["#d4af37", "#10b981", "#f59e0b", "#3b82f6"][Math.floor(Math.random() * 4)],
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${2 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      {/* Glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/20 via-transparent to-amber-500/20" />

      {/* Content */}
      <div className="relative text-center px-6 max-w-md">
        {/* Trophy */}
        <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-2xl shadow-amber-500/30">
          <svg className="w-12 h-12 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
        </div>

        <h1 className="text-4xl font-light text-amber-100 mb-4">
          Buluşma Tamamlandı!
        </h1>

        <p className="text-xl text-zinc-300 mb-2">
          <span className="text-amber-400">{partnerName}</span> ile buluştunuz
        </p>

        <p className="text-zinc-500 mb-8">
          Gerçek hayatta tanışmanın tadını çıkarın!
        </p>

        {/* Badge */}
        {badge && (
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-gradient-to-br from-amber-400/10 to-amber-600/10 border border-amber-400/30 mb-8">
            <div className="w-10 h-10 rounded-full bg-amber-400/20 flex items-center justify-center">
              <svg className="w-5 h-5 text-amber-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
            <div className="text-left">
              <p className="text-amber-300 font-medium">{badge.name}</p>
              <p className="text-amber-400/60 text-sm">{badge.description}</p>
            </div>
          </div>
        )}

        <button
          onClick={onContinue}
          className="w-full px-8 py-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-medium hover:from-emerald-400 hover:to-emerald-500 transition-all"
        >
          Harika!
        </button>
      </div>

      {/* Custom animation styles */}
      <style jsx>{`
        @keyframes confetti {
          0% {
            transform: translateY(-100vh) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(720deg);
            opacity: 0;
          }
        }
        .animate-confetti {
          animation: confetti 3s ease-out infinite;
        }
        @keyframes shimmer {
          100% {
            transform: translateX(200%);
          }
        }
        .animate-shimmer {
          animation: shimmer 2s infinite;
        }
      `}</style>
    </div>
  );
}

// ============ Main Page Component ============

export default function MeetupCheckinPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = params.matchId as string;
  const { accessToken, isLoading: authLoading, isAuthenticated } = useRequireAuth("/");

  const [status, setStatus] = useState<CheckinStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [badge, setBadge] = useState<{ name: string; description: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch status
  const fetchStatus = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`/api/v1/matches/${matchId}/checkin`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (res.ok) {
        const data: CheckinStatus = await res.json();
        setStatus(data);

        if (data.meetupCompleted) {
          setShowCelebration(true);
        }
      }
    } catch (error) {
      console.error("Failed to fetch checkin status:", error);
    } finally {
      setLoading(false);
    }
  }, [matchId, accessToken]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Perform check-in
  const handleCheckin = useCallback(async () => {
    if (!accessToken) return;
    setCheckinLoading(true);
    setError(null);

    try {
      // Get current location
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      const { latitude, longitude } = position.coords;

      const res = await fetch(`/api/v1/matches/${matchId}/checkin`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ latitude, longitude }),
      });

      const data: CheckinResponse = await res.json();

      if (data.meetupCompleted && data.badge) {
        setBadge(data.badge);
        setShowCelebration(true);
      } else {
        // Refresh status
        await fetchStatus();
      }
    } catch (error: any) {
      if (error.code === 1) {
        setError("Konum erişimi reddedildi. Lütfen ayarlardan izin verin.");
      } else if (error.code === 2) {
        setError("Konum alınamadı. Lütfen tekrar deneyin.");
      } else if (error.code === 3) {
        setError("Konum alma zaman aşımına uğradı.");
      } else {
        setError("Check-in yapılamadı. Lütfen tekrar deneyin.");
      }
    } finally {
      setCheckinLoading(false);
    }
  }, [matchId, fetchStatus, accessToken]);

  // Show celebration
  if (showCelebration && status) {
    return (
      <MeetupCompletedCelebration
        partnerName={status.partnerCheckin.name || "Partner"}
        badge={badge || undefined}
        onContinue={() => router.push("/matches")}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-zinc-950 via-black to-zinc-950" />
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-400/5 rounded-full blur-3xl" />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col px-6 py-12">
        {/* Header */}
        <header className="text-center mb-8">
          <h1 className="text-3xl font-light text-amber-100 mb-2">Fiziksel Buluşma</h1>
          <p className="text-zinc-500">Gerçek hayatta tanışın, check-in yapın</p>
        </header>

        {/* Deadline Counter */}
        {status?.physicalMeetupDeadline && (
          <div className="mb-8">
            <DeadlineCounter deadline={status.physicalMeetupDeadline} />
          </div>
        )}

        {/* Distance Display */}
        {status?.distance && status.partnerCheckin.name && (
          <div className="mb-8">
            <DistanceDisplay
              distance={status.distance}
              partnerName={status.partnerCheckin.name}
            />
          </div>
        )}

        {/* Main Check-in Button */}
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-sm">
            <PrestigeCheckinButton
              onCheckin={handleCheckin}
              loading={checkinLoading}
              disabled={status?.meetupCompleted || false}
              hasCheckedIn={!!status?.myCheckin?.isValid}
              partnerCheckedIn={status?.partnerCheckin.checkedIn || false}
              partnerName={status?.partnerCheckin.name || "Partner"}
            />
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-8 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-center">
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Info Section */}
        <footer className="mt-8 text-center">
          <div className="inline-flex items-center gap-2 text-xs text-zinc-600">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Her iki taraf da 50m içinde check-in yapmalı</span>
          </div>
        </footer>
      </div>

      {/* Custom animation styles */}
      <style jsx>{`
        @keyframes shimmer {
          100% {
            transform: translateX(200%);
          }
        }
        .animate-shimmer {
          animation: shimmer 2s infinite;
        }
      `}</style>
    </div>
  );
}
