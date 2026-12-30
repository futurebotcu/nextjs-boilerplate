/**
 * Socket.io Event Types and Interfaces for Tanis Video Calling
 */

// ============ Call Room Types ============

export interface CallRoom {
  matchId: string;
  participants: Map<string, CallParticipant>;
  status: "waiting" | "active" | "ended";
  startedAt: Date | null;
  endedAt: Date | null;
  icebreakerQuestions: IcebreakerQuestion[];
  currentQuestionIndex: number;
  questionTimer: NodeJS.Timeout | null;
  callTimer: NodeJS.Timeout | null;
  maxDurationTimer: NodeJS.Timeout | null;
}

export interface CallParticipant {
  odaId: string;
  odaKatilimTarihi: Date;
  odadaMi: boolean;
  hazirMi: boolean;
  akisDurumu: "bekliyor" | "baglandi" | "tamamlandi";
}

export interface IcebreakerQuestion {
  id: string;
  question: string;
  category: string;
  emittedAt?: Date;
}

// ============ WebRTC Signaling Types ============

export interface RTCOffer {
  type: "offer";
  sdp: string;
}

export interface RTCAnswer {
  type: "answer";
  sdp: string;
}

export interface RTCIceCandidate {
  candidate: string;
  sdpMid: string | null;
  sdpMLineIndex: number | null;
}

// ============ Client -> Server Events ============

export interface ClientToServerEvents {
  // Authentication
  authenticate: (data: { token: string }) => void;

  // Call room events
  "call:join": (data: { matchId: string }) => void;
  "call:leave": (data: { matchId: string }) => void;
  "call:ready": (data: { matchId: string }) => void;
  "call:end": (data: { matchId: string }) => void;

  // WebRTC signaling
  "rtc:offer": (data: { matchId: string; offer: RTCOffer }) => void;
  "rtc:answer": (data: { matchId: string; answer: RTCAnswer }) => void;
  "rtc:ice-candidate": (data: { matchId: string; candidate: RTCIceCandidate }) => void;

  // Chat during call (optional)
  "call:message": (data: { matchId: string; message: string }) => void;
}

// ============ Server -> Client Events ============

export interface ServerToClientEvents {
  // Authentication
  "auth:success": (data: { userId: string; name: string }) => void;
  "auth:error": (data: { message: string }) => void;

  // Call room events
  "call:user-joined": (data: { userId: string; name: string; photoUrl: string }) => void;
  "call:user-left": (data: { userId: string }) => void;
  "call:user-ready": (data: { userId: string }) => void;
  "call:started": (data: { startedAt: string; maxDurationSeconds: number }) => void;
  "call:ended": (data: { endedAt: string; durationSeconds: number; reason: CallEndReason }) => void;
  "call:timer-update": (data: { elapsedSeconds: number; remainingSeconds: number }) => void;

  // Icebreaker questions
  "icebreaker:question": (data: { question: IcebreakerQuestion; questionNumber: number; totalQuestions: number }) => void;
  "icebreaker:all-questions": (data: { questions: IcebreakerQuestion[] }) => void;

  // WebRTC signaling
  "rtc:offer": (data: { userId: string; offer: RTCOffer }) => void;
  "rtc:answer": (data: { userId: string; answer: RTCAnswer }) => void;
  "rtc:ice-candidate": (data: { userId: string; candidate: RTCIceCandidate }) => void;

  // Verdict trigger
  "verdict:required": (data: { matchId: string; callDuration: number; canSubmitVerdict: boolean }) => void;

  // Chat during call
  "call:message": (data: { userId: string; message: string; timestamp: string }) => void;

  // Errors
  "error": (data: { code: string; message: string }) => void;
}

// ============ Inter-Server Events ============

export interface InterServerEvents {
  ping: () => void;
}

// ============ Socket Data ============

export interface SocketData {
  userId: string;
  userName: string;
  userPhotoUrl: string;
  authenticated: boolean;
}

// ============ Call End Reasons ============

export type CallEndReason =
  | "max_duration_reached"      // 5 dakika doldu
  | "min_duration_reached"      // 3 dakika doldu, kullanıcı sonlandırdı
  | "user_ended"                // Kullanıcı erken sonlandırdı (3 dk öncesi)
  | "partner_disconnected"      // Karşı taraf bağlantıyı kopardı
  | "both_left"                 // Her iki taraf da ayrıldı
  | "error";                    // Teknik hata

// ============ Call Duration Constants ============

export const CALL_DURATION = {
  MIN_SECONDS: 180,             // 3 dakika minimum
  MAX_SECONDS: 300,             // 5 dakika maximum
  QUESTION_INTERVAL_SECONDS: 90, // Her 90 saniyede bir soru
  TIMER_UPDATE_INTERVAL: 1000,  // Her saniye timer güncelleme
} as const;

// ============ Error Codes ============

export const SOCKET_ERROR_CODES = {
  AUTH_REQUIRED: "AUTH_REQUIRED",
  AUTH_FAILED: "AUTH_FAILED",
  MATCH_NOT_FOUND: "MATCH_NOT_FOUND",
  NOT_PARTICIPANT: "NOT_PARTICIPANT",
  CALL_ALREADY_ACTIVE: "CALL_ALREADY_ACTIVE",
  CALL_NOT_FOUND: "CALL_NOT_FOUND",
  CALL_NOT_ACTIVE: "CALL_NOT_ACTIVE",
  PARTNER_NOT_READY: "PARTNER_NOT_READY",
  INVALID_MESSAGE: "INVALID_MESSAGE",
} as const;
