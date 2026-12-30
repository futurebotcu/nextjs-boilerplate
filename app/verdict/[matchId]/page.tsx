"use client";

/**
 * Verdict (Decision) Page
 *
 * The critical moment after a 5-minute video call.
 * Users decide: Continue or Pass?
 *
 * Features:
 * - Elegant Accept/Reject UI
 * - Partner info display
 * - Call duration summary
 * - Discipline warnings
 * - Mutual accept celebration
 */

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useRequireAuth } from "@/lib/context";

interface VerdictResponse {
  success: boolean;
  verdict: "accept" | "reject";
  bothSubmitted: boolean;
  isMutualAccept: boolean;
  conversation?: {
    id: string;
    openedAt: string;
    physicalMeetupDeadline: string;
    partner: {
      id: string;
      name: string;
      photoUrl: string;
    };
  };
  callDuration: number;
  message: string;
  disciplineWarning?: {
    type: string;
    message: string;
    suspendedUntil?: string;
  };
}

interface VerdictStatus {
  myVerdict: "accept" | "reject" | null;
  partnerVerdictSubmitted: boolean;
  isMutualAccept: boolean;
  status: "waiting_for_your_verdict" | "waiting_for_partner" | "mutual_accept" | "no_match";
}

// ============ Sub-Components ============

function PartnerCard({ name, photoUrl, callDuration }: {
  name: string;
  photoUrl?: string;
  callDuration: number;
}) {
  const minutes = Math.floor(callDuration / 60);
  const seconds = callDuration % 60;

  return (
    <div className="text-center">
      {/* Photo */}
      <div className="relative w-32 h-32 mx-auto mb-6">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-400/20 to-amber-600/20 blur-xl" />
        <div className="relative w-full h-full rounded-full overflow-hidden border-2 border-amber-400/30">
          {photoUrl ? (
            <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
              <span className="text-4xl text-zinc-600">{name.charAt(0).toUpperCase()}</span>
            </div>
          )}
        </div>
        {/* Online indicator */}
        <div className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-black" />
      </div>

      {/* Name */}
      <h2 className="text-2xl font-light text-amber-50 mb-2">{name}</h2>

      {/* Call duration badge */}
      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-800/50 border border-zinc-700/50">
        <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-sm text-zinc-300">
          {minutes}:{String(seconds).padStart(2, "0")} görüşme
        </span>
      </div>
    </div>
  );
}

function VerdictButton({ type, onClick, disabled, isSelected }: {
  type: "accept" | "reject";
  onClick: () => void;
  disabled: boolean;
  isSelected: boolean;
}) {
  const isAccept = type === "accept";

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        relative overflow-hidden rounded-2xl p-6 w-full
        transition-all duration-500 transform
        ${disabled ? "opacity-50 cursor-not-allowed" : "hover:scale-[1.02] active:scale-[0.98]"}
        ${isSelected ? "ring-2 ring-offset-2 ring-offset-black" : ""}
        ${isAccept
          ? `bg-gradient-to-br from-emerald-600 to-emerald-700 ${isSelected ? "ring-emerald-400" : ""}`
          : `bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700 ${isSelected ? "ring-zinc-400" : ""}`
        }
      `}
    >
      {/* Glow effect */}
      {isAccept && (
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/20 to-transparent" />
      )}

      <div className="relative flex flex-col items-center gap-3">
        {/* Icon */}
        <div className={`
          w-16 h-16 rounded-full flex items-center justify-center
          ${isAccept ? "bg-emerald-500/30" : "bg-zinc-700/50"}
        `}>
          {isAccept ? (
            <svg className="w-8 h-8 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          ) : (
            <svg className="w-8 h-8 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
        </div>

        {/* Text */}
        <div>
          <h3 className={`text-xl font-medium ${isAccept ? "text-emerald-100" : "text-zinc-300"}`}>
            {isAccept ? "Devam Et" : "Pas Geç"}
          </h3>
          <p className={`text-sm mt-1 ${isAccept ? "text-emerald-300/70" : "text-zinc-500"}`}>
            {isAccept ? "DM'i aç ve tanışmaya devam et" : "Bu sefer olmadı"}
          </p>
        </div>
      </div>
    </button>
  );
}

function DisciplineWarning({ warning }: {
  warning: { type: string; message: string; suspendedUntil?: string };
}) {
  const isError = warning.type === "excessive_selectivity" || warning.type === "pass_suspension";

  return (
    <div className={`
      rounded-xl p-4 border
      ${isError
        ? "bg-red-500/10 border-red-500/30"
        : "bg-amber-500/10 border-amber-500/30"
      }
    `}>
      <div className="flex items-start gap-3">
        <div className={`
          w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
          ${isError ? "bg-red-500/20" : "bg-amber-500/20"}
        `}>
          <svg className={`w-4 h-4 ${isError ? "text-red-400" : "text-amber-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <div>
          <p className={`text-sm ${isError ? "text-red-200" : "text-amber-200"}`}>
            {warning.message}
          </p>
          {warning.suspendedUntil && (
            <p className="text-xs text-red-400/70 mt-1">
              Askıya alma tarihi: {new Date(warning.suspendedUntil).toLocaleDateString("tr-TR")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function MutualAcceptCelebration({ partnerName, onContinue }: {
  partnerName: string;
  onContinue: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden">
      {/* Celebration particles */}
      <div className="absolute inset-0">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 rounded-full bg-amber-400 animate-float"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${3 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      {/* Glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-amber-400/10 via-transparent to-emerald-500/10" />

      {/* Content */}
      <div className="relative text-center px-6">
        {/* Hearts animation */}
        <div className="flex justify-center gap-4 mb-8">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center animate-pulse">
            <svg className="w-10 h-10 text-black" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center animate-pulse" style={{ animationDelay: "0.5s" }}>
            <svg className="w-10 h-10 text-black" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
        </div>

        <h1 className="text-4xl font-light text-amber-100 mb-4">
          Eşleşme!
        </h1>

        <p className="text-xl text-zinc-300 mb-2">
          Sen ve <span className="text-amber-400 font-medium">{partnerName}</span>
        </p>

        <p className="text-zinc-500 mb-8">
          İkiniz de devam etmeyi seçtiniz. DM'iniz açıldı!
        </p>

        {/* 5-day deadline notice */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-400/10 border border-amber-400/30 mb-8">
          <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-sm text-amber-300">5 gün içinde buluşmayı planla</span>
        </div>

        <button
          onClick={onContinue}
          className="w-full max-w-xs mx-auto px-8 py-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-medium hover:from-amber-400 hover:to-amber-500 transition-all transform hover:scale-105"
        >
          Mesajlaşmaya Başla
        </button>
      </div>

      {/* Custom animation styles */}
      <style jsx>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0) scale(1);
            opacity: 0.6;
          }
          50% {
            transform: translateY(-20px) scale(1.2);
            opacity: 1;
          }
        }
        .animate-float {
          animation: float 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

function WaitingForPartner({ partnerName }: { partnerName: string }) {
  return (
    <div className="text-center py-8">
      <div className="w-16 h-16 mx-auto mb-6 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
      <h3 className="text-xl text-amber-100 mb-2">Kararın Gönderildi</h3>
      <p className="text-zinc-400">
        <span className="text-amber-400">{partnerName}</span>'in kararı bekleniyor...
      </p>
    </div>
  );
}

function NoMatch({ partnerName, onBack }: { partnerName: string; onBack: () => void }) {
  return (
    <div className="text-center py-8">
      <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-zinc-800 flex items-center justify-center">
        <svg className="w-10 h-10 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 className="text-xl text-zinc-200 mb-2">Bu Sefer Olmadı</h3>
      <p className="text-zinc-500 mb-6">
        Sen ve {partnerName} farklı yönlere gidiyorsunuz. Yeni eşleşmeler seni bekliyor!
      </p>
      <button
        onClick={onBack}
        className="px-6 py-3 rounded-xl bg-zinc-800 text-white hover:bg-zinc-700 transition-colors"
      >
        Keşfetmeye Devam Et
      </button>
    </div>
  );
}

// ============ Main Page Component ============

export default function VerdictPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = params.matchId as string;
  const { accessToken, isLoading: authLoading, isAuthenticated } = useRequireAuth("/");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedVerdict, setSelectedVerdict] = useState<"accept" | "reject" | null>(null);
  const [verdictStatus, setVerdictStatus] = useState<VerdictStatus | null>(null);
  const [response, setResponse] = useState<VerdictResponse | null>(null);
  const [partnerInfo, setPartnerInfo] = useState<{ name: string; photoUrl: string; callDuration: number } | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch initial verdict status
  useEffect(() => {
    if (!accessToken) return;

    const fetchStatus = async () => {
      try {
        const res = await fetch(`/api/v1/matches/${matchId}/verdict`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (res.ok) {
          const data = await res.json();
          setVerdictStatus(data);

          // If already mutual accept, show celebration
          if (data.isMutualAccept) {
            setShowCelebration(true);
          }
        }
      } catch (error) {
        console.error("Failed to fetch verdict status:", error);
      } finally {
        setLoading(false);
      }
    };

    // Fetch match info for partner details
    const fetchMatchInfo = async () => {
      try {
        const res = await fetch(`/api/v1/matches/${matchId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (res.ok) {
          const data = await res.json();
          setPartnerInfo({
            name: data.user?.name || "Partner",
            photoUrl: data.user?.photoUrl || "",
            callDuration: 300, // Default, will be updated from call session
          });
        }
      } catch (error) {
        console.error("Failed to fetch match info:", error);
      }
    };

    fetchStatus();
    fetchMatchInfo();
  }, [matchId, accessToken]);

  const submitVerdict = useCallback(async (verdict: "accept" | "reject") => {
    if (!accessToken) return;
    setSubmitting(true);
    setSelectedVerdict(verdict);

    try {
      const res = await fetch(`/api/v1/matches/${matchId}/verdict`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ verdict }),
      });

      const data: VerdictResponse = await res.json();
      setResponse(data);

      if (data.isMutualAccept) {
        setShowCelebration(true);
      } else if (data.bothSubmitted && !data.isMutualAccept) {
        // No match
        setVerdictStatus(prev => prev ? { ...prev, status: "no_match" } : null);
      } else {
        // Waiting for partner
        setVerdictStatus(prev => prev ? { ...prev, status: "waiting_for_partner", myVerdict: verdict } : null);

        // Poll for partner verdict
        pollIntervalRef.current = setInterval(async () => {
          const pollRes = await fetch(`/api/v1/matches/${matchId}/verdict`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });

          if (pollRes.ok) {
            const pollData = await pollRes.json();

            if (pollData.isMutualAccept) {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
              setShowCelebration(true);
            } else if (pollData.status === "no_match") {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
              setVerdictStatus(prev => prev ? { ...prev, status: "no_match" } : null);
            }
          }
        }, 3000);

        // Clear after 2 minutes
        setTimeout(() => {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        }, 120000);
      }
    } catch (error) {
      console.error("Failed to submit verdict:", error);
    } finally {
      setSubmitting(false);
    }
  }, [matchId, accessToken]);

  const handleContinueToChat = useCallback(() => {
    if (response?.conversation) {
      router.push(`/chat/${response.conversation.id}`);
    } else {
      router.push("/matches");
    }
  }, [response, router]);

  // Show celebration if mutual accept
  if (showCelebration && partnerInfo) {
    return (
      <MutualAcceptCelebration
        partnerName={partnerInfo.name}
        onContinue={handleContinueToChat}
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
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-400/5 rounded-full blur-3xl" />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-light text-amber-100 mb-2">Karar Zamanı</h1>
            <p className="text-zinc-500">Bu bağlantıya devam etmek ister misin?</p>
          </div>

          {/* Partner Card */}
          {partnerInfo && (
            <div className="mb-8">
              <PartnerCard
                name={partnerInfo.name}
                photoUrl={partnerInfo.photoUrl}
                callDuration={partnerInfo.callDuration}
              />
            </div>
          )}

          {/* Discipline Warning */}
          {response?.disciplineWarning && (
            <div className="mb-6">
              <DisciplineWarning warning={response.disciplineWarning} />
            </div>
          )}

          {/* Verdict Buttons or Status */}
          {verdictStatus?.status === "waiting_for_your_verdict" ? (
            <div className="space-y-4">
              <VerdictButton
                type="accept"
                onClick={() => submitVerdict("accept")}
                disabled={submitting}
                isSelected={selectedVerdict === "accept"}
              />
              <VerdictButton
                type="reject"
                onClick={() => submitVerdict("reject")}
                disabled={submitting}
                isSelected={selectedVerdict === "reject"}
              />
            </div>
          ) : verdictStatus?.status === "waiting_for_partner" && partnerInfo ? (
            <WaitingForPartner partnerName={partnerInfo.name} />
          ) : verdictStatus?.status === "no_match" && partnerInfo ? (
            <NoMatch partnerName={partnerInfo.name} onBack={() => router.push("/discover")} />
          ) : null}

          {/* Warning text */}
          {verdictStatus?.status === "waiting_for_your_verdict" && (
            <p className="text-center text-xs text-zinc-600 mt-6">
              Dikkat: Üst üste 2'den fazla red, aşırı seçicilik cezasına neden olabilir.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
