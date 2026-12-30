"use client";

/**
 * Luxury Video Call Page
 *
 * Features:
 * - Black/gold premium design
 * - Countdown timer (5:00 → 0:00)
 * - Animated icebreaker question cards
 * - WebRTC video streams
 * - Auto-redirect to verdict on call end
 */

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useVideoCall } from "@/lib/socket/useVideoCall";
import { useRequireAuth } from "@/lib/context";
import { IcebreakerQuestion } from "@/lib/socket/types";

// ============ Sub-Components ============

function LuxuryTimer({ remaining, elapsed, isActive }: {
  remaining: number;
  elapsed: number;
  isActive: boolean;
}) {
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const progress = elapsed / 300; // 5 minutes max

  const isWarning = remaining <= 60;
  const isCritical = remaining <= 30;

  return (
    <div className="relative">
      {/* Glow effect */}
      <div className={`absolute inset-0 blur-xl transition-colors duration-1000 ${
        isCritical ? "bg-red-500/30" :
        isWarning ? "bg-amber-500/20" :
        "bg-amber-400/10"
      }`} />

      {/* Timer container */}
      <div className="relative flex flex-col items-center">
        {/* Progress ring */}
        <div className="relative w-32 h-32">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            {/* Background ring */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="rgba(255,215,0,0.1)"
              strokeWidth="2"
            />
            {/* Progress ring */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke={isCritical ? "#ef4444" : isWarning ? "#f59e0b" : "#d4af37"}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${progress * 283} 283`}
              className="transition-all duration-1000"
            />
          </svg>

          {/* Time display */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`font-mono text-4xl font-light tracking-wider ${
              isCritical ? "text-red-400" :
              isWarning ? "text-amber-400" :
              "text-amber-100"
            }`}>
              {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
            </span>
          </div>
        </div>

        {/* Status text */}
        <div className="mt-3 text-xs uppercase tracking-[0.3em] text-amber-400/60">
          {isActive ? (
            isCritical ? "Son Saniyeler" :
            isWarning ? "Bitiyor" :
            "Görüşme Devam Ediyor"
          ) : "Bağlanıyor..."}
        </div>
      </div>
    </div>
  );
}

function IcebreakerCard({ question, questionNumber, total, isNew }: {
  question: IcebreakerQuestion;
  questionNumber: number;
  total: number;
  isNew: boolean;
}) {
  return (
    <div className={`
      relative overflow-hidden rounded-2xl
      bg-gradient-to-br from-zinc-900/95 via-zinc-900/90 to-zinc-800/80
      border border-amber-400/20 backdrop-blur-xl
      shadow-2xl shadow-amber-900/20
      transition-all duration-700
      ${isNew ? "animate-slideUp" : ""}
    `}>
      {/* Gold accent line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />

      {/* Content */}
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-400/10 flex items-center justify-center">
              <span className="text-amber-400 text-sm">?</span>
            </div>
            <span className="text-xs uppercase tracking-[0.2em] text-amber-400/60">
              Soru {questionNumber}/{total}
            </span>
          </div>
          <div className="text-xs text-zinc-500">
            {question.category === "personality" ? "Kişilik" :
             question.category === "lifestyle" ? "Yaşam Tarzı" :
             question.category === "dreams" ? "Hayaller" :
             question.category === "fun" ? "Eğlence" :
             question.category === "hobby" ? "Hobiler" : "Genel"}
          </div>
        </div>

        {/* Question */}
        <p className="text-lg text-amber-50 leading-relaxed font-light">
          "{question.question}"
        </p>
      </div>

      {/* Bottom glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-32 h-8 bg-amber-400/5 blur-xl" />
    </div>
  );
}

function VideoContainer({ stream, isSelf, name, isConnected }: {
  stream: MediaStream | null;
  isSelf: boolean;
  name?: string;
  isConnected: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className={`
      relative overflow-hidden rounded-2xl
      ${isSelf ? "w-32 h-44 md:w-40 md:h-56" : "w-full h-full"}
      bg-zinc-900 border border-zinc-800
      ${isSelf ? "shadow-lg" : "shadow-2xl shadow-black/50"}
    `}>
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isSelf}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-950">
          {isConnected ? (
            <div className="animate-pulse">
              <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center">
                <svg className="w-8 h-8 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-3 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
              <p className="text-xs text-zinc-500">Bağlanıyor...</p>
            </div>
          )}
        </div>
      )}

      {/* Name badge */}
      {name && (
        <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm">
          <span className="text-xs text-white font-medium">{isSelf ? "Sen" : name}</span>
        </div>
      )}

      {/* Gold frame for self video */}
      {isSelf && (
        <div className="absolute inset-0 rounded-2xl border border-amber-400/30 pointer-events-none" />
      )}
    </div>
  );
}

function ControlBar({ onEndCall, isActive, canEnd }: {
  onEndCall: () => void;
  isActive: boolean;
  canEnd: boolean;
}) {
  return (
    <div className="flex items-center justify-center gap-4">
      {/* Mute button (decorative for now) */}
      <button className="w-14 h-14 rounded-full bg-zinc-800/80 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:bg-zinc-700 transition-colors">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
      </button>

      {/* End call button */}
      <button
        onClick={onEndCall}
        disabled={!isActive}
        className={`
          w-16 h-16 rounded-full flex items-center justify-center
          transition-all duration-300 transform
          ${isActive
            ? "bg-gradient-to-br from-red-500 to-red-600 hover:from-red-400 hover:to-red-500 hover:scale-105 shadow-lg shadow-red-500/30"
            : "bg-zinc-800 cursor-not-allowed"
          }
        `}
      >
        <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.517l2.257-1.128a1 1 0 00.502-1.21L9.228 3.683A1 1 0 008.279 3H5z" />
        </svg>
      </button>

      {/* Camera toggle (decorative for now) */}
      <button className="w-14 h-14 rounded-full bg-zinc-800/80 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:bg-zinc-700 transition-colors">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      </button>
    </div>
  );
}

// ============ Main Page Component ============

export default function VideoCallPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = params.matchId as string;

  // Get auth from context
  const { accessToken, isLoading: authLoading, isAuthenticated } = useRequireAuth("/");
  const [currentQuestion, setCurrentQuestion] = useState<IcebreakerQuestion | null>(null);
  const [isNewQuestion, setIsNewQuestion] = useState(false);

  const handleVerdictRequired = useCallback((mId: string, canSubmit: boolean) => {
    // Redirect to verdict page
    setTimeout(() => {
      router.push(`/verdict/${mId}`);
    }, 1500);
  }, [router]);

  const handleCallEnded = useCallback((duration: number, reason: string) => {
    console.log("Call ended:", duration, reason);
  }, []);

  const {
    callState,
    localStream,
    remoteStream,
    connect,
    disconnect,
    setReady,
    endCall,
  } = useVideoCall({
    matchId,
    token: accessToken || "",
    onVerdictRequired: handleVerdictRequired,
    onCallEnded: handleCallEnded,
  });

  // Handle new icebreaker questions
  useEffect(() => {
    if (callState.currentQuestion && callState.currentQuestion !== currentQuestion) {
      setCurrentQuestion(callState.currentQuestion);
      setIsNewQuestion(true);
      setTimeout(() => setIsNewQuestion(false), 700);
    }
  }, [callState.currentQuestion, currentQuestion]);

  // Auto-connect on mount
  useEffect(() => {
    if (accessToken && callState.status === "disconnected") {
      connect();
    }
  }, [accessToken, callState.status, connect]);

  // Auto-ready when media is available
  useEffect(() => {
    if (callState.status === "waiting" && localStream) {
      setTimeout(() => setReady(), 1000);
    }
  }, [callState.status, localStream, setReady]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
          <p className="text-zinc-400">Oturum kontrol ediliyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      {/* Background gradient */}
      <div className="fixed inset-0 bg-gradient-to-br from-zinc-950 via-black to-zinc-950" />

      {/* Ambient glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-400/5 rounded-full blur-3xl" />
      <div className="fixed bottom-0 right-0 w-64 h-64 bg-amber-400/3 rounded-full blur-3xl" />

      {/* Main content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header with timer */}
        <header className="flex-shrink-0 p-6 flex justify-center">
          <LuxuryTimer
            remaining={callState.remainingSeconds}
            elapsed={callState.elapsedSeconds}
            isActive={callState.status === "active"}
          />
        </header>

        {/* Video area */}
        <main className="flex-1 relative px-4 pb-4">
          {/* Remote video (full screen) */}
          <div className="absolute inset-4 rounded-3xl overflow-hidden">
            <VideoContainer
              stream={remoteStream}
              isSelf={false}
              name={callState.partnerName || undefined}
              isConnected={callState.status === "active" || callState.status === "ready"}
            />
          </div>

          {/* Local video (picture-in-picture) */}
          <div className="absolute top-8 right-8 z-20">
            <VideoContainer
              stream={localStream}
              isSelf={true}
              name="Sen"
              isConnected={true}
            />
          </div>

          {/* Partner waiting indicator */}
          {callState.status === "waiting" && !callState.partnerId && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
                <h2 className="text-xl font-light text-amber-100 mb-2">Eşleşmen Bekleniyor</h2>
                <p className="text-sm text-zinc-500">Karşı tarafın katılması bekleniyor...</p>
              </div>
            </div>
          )}

          {/* Partner ready indicator */}
          {callState.status === "waiting" && callState.partnerId && !callState.partnerReady && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-400/10 flex items-center justify-center">
                  <span className="text-2xl">👋</span>
                </div>
                <h2 className="text-xl font-light text-amber-100 mb-2">{callState.partnerName} Katıldı</h2>
                <p className="text-sm text-zinc-500">Hazırlanıyor...</p>
              </div>
            </div>
          )}
        </main>

        {/* Icebreaker question area */}
        {currentQuestion && callState.status === "active" && (
          <div className="flex-shrink-0 px-4 pb-4">
            <div className="max-w-lg mx-auto">
              <IcebreakerCard
                question={currentQuestion}
                questionNumber={callState.questionNumber}
                total={callState.totalQuestions}
                isNew={isNewQuestion}
              />
            </div>
          </div>
        )}

        {/* Control bar */}
        <footer className="flex-shrink-0 p-6">
          <ControlBar
            onEndCall={endCall}
            isActive={callState.status === "active"}
            canEnd={callState.elapsedSeconds >= 180}
          />
        </footer>
      </div>

      {/* Call ended overlay */}
      {callState.status === "ended" && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center">
          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
              <svg className="w-10 h-10 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-light text-amber-100 mb-2">Görüşme Tamamlandı</h2>
            <p className="text-zinc-400 mb-6">
              {Math.floor(callState.elapsedSeconds / 60)} dakika {callState.elapsedSeconds % 60} saniye
            </p>
            <p className="text-sm text-amber-400/60">Karar ekranına yönlendiriliyorsunuz...</p>
          </div>
        </div>
      )}

      {/* Error overlay */}
      {callState.error && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center">
          <div className="text-center max-w-sm mx-auto px-6">
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
              <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-xl font-light text-red-100 mb-2">Bağlantı Hatası</h2>
            <p className="text-zinc-400 mb-6">{callState.error}</p>
            <button
              onClick={() => router.back()}
              className="px-6 py-3 rounded-xl bg-zinc-800 text-white hover:bg-zinc-700 transition-colors"
            >
              Geri Dön
            </button>
          </div>
        </div>
      )}

      {/* Custom styles */}
      <style jsx>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideUp {
          animation: slideUp 0.7s ease-out;
        }
      `}</style>
    </div>
  );
}
