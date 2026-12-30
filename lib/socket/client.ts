/**
 * Socket.io Client for Tanis Video Calling
 *
 * Provides React hooks and utilities for real-time video call functionality.
 */

import { io, Socket } from "socket.io-client";
import {
  ClientToServerEvents,
  ServerToClientEvents,
  IcebreakerQuestion,
  CallEndReason,
  CALL_DURATION,
} from "./types";

// ============ Socket Instance ============

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

// ============ Connection Management ============

export function getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> | null {
  return socket;
}

/**
 * Connect to the socket server.
 * Can be called with or without a token:
 * - With token: Connects and automatically authenticates
 * - Without token: Connects only, authenticate separately via socket.emit("authenticate", { token })
 */
export function connectSocket(token?: string): Socket<ServerToClientEvents, ClientToServerEvents> {
  // Return existing socket if already connected
  if (socket?.connected) {
    // If token provided and already connected, re-authenticate
    if (token) {
      socket.emit("authenticate", { token });
    }
    return socket;
  }

  // Clean up existing disconnected socket
  if (socket) {
    socket.removeAllListeners();
    socket = null;
  }

  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL ||
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:3001");

  socket = io(socketUrl, {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
    transports: ["websocket", "polling"],
  });

  // Set up core event handlers
  socket.on("connect", () => {
    console.log("[Socket.io] Connected, socket id:", socket?.id);
    // Auto-authenticate if token was provided
    if (token) {
      socket?.emit("authenticate", { token });
    }
  });

  socket.on("disconnect", (reason) => {
    console.log("[Socket.io] Disconnected:", reason);
  });

  socket.on("connect_error", (error) => {
    console.error("[Socket.io] Connection error:", error.message);
  });

  // Connect
  socket.connect();

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// ============ Call Room Actions ============

export function joinCall(matchId: string): void {
  socket?.emit("call:join", { matchId });
}

export function leaveCall(matchId: string): void {
  socket?.emit("call:leave", { matchId });
}

export function markReady(matchId: string): void {
  socket?.emit("call:ready", { matchId });
}

export function endCall(matchId: string): void {
  socket?.emit("call:end", { matchId });
}

// ============ WebRTC Signaling ============

export function sendOffer(matchId: string, offer: RTCSessionDescriptionInit): void {
  socket?.emit("rtc:offer", { matchId, offer: offer as any });
}

export function sendAnswer(matchId: string, answer: RTCSessionDescriptionInit): void {
  socket?.emit("rtc:answer", { matchId, answer: answer as any });
}

export function sendIceCandidate(matchId: string, candidate: RTCIceCandidate): void {
  socket?.emit("rtc:ice-candidate", {
    matchId,
    candidate: {
      candidate: candidate.candidate,
      sdpMid: candidate.sdpMid,
      sdpMLineIndex: candidate.sdpMLineIndex,
    },
  });
}

// ============ Chat ============

export function sendCallMessage(matchId: string, message: string): void {
  socket?.emit("call:message", { matchId, message });
}

// ============ Event Listeners ============

export interface CallEventListeners {
  onAuthSuccess?: (data: { userId: string; name: string }) => void;
  onAuthError?: (data: { message: string }) => void;
  onUserJoined?: (data: { userId: string; name: string; photoUrl: string }) => void;
  onUserLeft?: (data: { userId: string }) => void;
  onUserReady?: (data: { userId: string }) => void;
  onCallStarted?: (data: { startedAt: string; maxDurationSeconds: number }) => void;
  onCallEnded?: (data: { endedAt: string; durationSeconds: number; reason: CallEndReason }) => void;
  onTimerUpdate?: (data: { elapsedSeconds: number; remainingSeconds: number }) => void;
  onIcebreakerQuestion?: (data: { question: IcebreakerQuestion; questionNumber: number; totalQuestions: number }) => void;
  onAllQuestions?: (data: { questions: IcebreakerQuestion[] }) => void;
  onVerdictRequired?: (data: { matchId: string; callDuration: number; canSubmitVerdict: boolean }) => void;
  onRTCOffer?: (data: { userId: string; offer: RTCSessionDescriptionInit }) => void;
  onRTCAnswer?: (data: { userId: string; answer: RTCSessionDescriptionInit }) => void;
  onRTCIceCandidate?: (data: { userId: string; candidate: RTCIceCandidateInit }) => void;
  onCallMessage?: (data: { userId: string; message: string; timestamp: string }) => void;
  onError?: (data: { code: string; message: string }) => void;
}

export function setupCallListeners(listeners: CallEventListeners): () => void {
  if (!socket) return () => {};

  // Authentication
  if (listeners.onAuthSuccess) socket.on("auth:success", listeners.onAuthSuccess);
  if (listeners.onAuthError) socket.on("auth:error", listeners.onAuthError);

  // Call events
  if (listeners.onUserJoined) socket.on("call:user-joined", listeners.onUserJoined);
  if (listeners.onUserLeft) socket.on("call:user-left", listeners.onUserLeft);
  if (listeners.onUserReady) socket.on("call:user-ready", listeners.onUserReady);
  if (listeners.onCallStarted) socket.on("call:started", listeners.onCallStarted);
  if (listeners.onCallEnded) socket.on("call:ended", listeners.onCallEnded);
  if (listeners.onTimerUpdate) socket.on("call:timer-update", listeners.onTimerUpdate);

  // Icebreaker
  if (listeners.onIcebreakerQuestion) socket.on("icebreaker:question", listeners.onIcebreakerQuestion);
  if (listeners.onAllQuestions) socket.on("icebreaker:all-questions", listeners.onAllQuestions);

  // Verdict
  if (listeners.onVerdictRequired) socket.on("verdict:required", listeners.onVerdictRequired);

  // WebRTC
  if (listeners.onRTCOffer) socket.on("rtc:offer", listeners.onRTCOffer as any);
  if (listeners.onRTCAnswer) socket.on("rtc:answer", listeners.onRTCAnswer as any);
  if (listeners.onRTCIceCandidate) socket.on("rtc:ice-candidate", listeners.onRTCIceCandidate as any);

  // Chat & Errors
  if (listeners.onCallMessage) socket.on("call:message", listeners.onCallMessage);
  if (listeners.onError) socket.on("error", listeners.onError);

  // Return cleanup function
  return () => {
    if (!socket) return;

    if (listeners.onAuthSuccess) socket.off("auth:success", listeners.onAuthSuccess);
    if (listeners.onAuthError) socket.off("auth:error", listeners.onAuthError);
    if (listeners.onUserJoined) socket.off("call:user-joined", listeners.onUserJoined);
    if (listeners.onUserLeft) socket.off("call:user-left", listeners.onUserLeft);
    if (listeners.onUserReady) socket.off("call:user-ready", listeners.onUserReady);
    if (listeners.onCallStarted) socket.off("call:started", listeners.onCallStarted);
    if (listeners.onCallEnded) socket.off("call:ended", listeners.onCallEnded);
    if (listeners.onTimerUpdate) socket.off("call:timer-update", listeners.onTimerUpdate);
    if (listeners.onIcebreakerQuestion) socket.off("icebreaker:question", listeners.onIcebreakerQuestion);
    if (listeners.onAllQuestions) socket.off("icebreaker:all-questions", listeners.onAllQuestions);
    if (listeners.onVerdictRequired) socket.off("verdict:required", listeners.onVerdictRequired);
    if (listeners.onRTCOffer) socket.off("rtc:offer", listeners.onRTCOffer as any);
    if (listeners.onRTCAnswer) socket.off("rtc:answer", listeners.onRTCAnswer as any);
    if (listeners.onRTCIceCandidate) socket.off("rtc:ice-candidate", listeners.onRTCIceCandidate as any);
    if (listeners.onCallMessage) socket.off("call:message", listeners.onCallMessage);
    if (listeners.onError) socket.off("error", listeners.onError);
  };
}

// ============ Utility Functions ============

export function isConnected(): boolean {
  return socket?.connected ?? false;
}

export function getCallDurationLimits() {
  return {
    minSeconds: CALL_DURATION.MIN_SECONDS,
    maxSeconds: CALL_DURATION.MAX_SECONDS,
    questionIntervalSeconds: CALL_DURATION.QUESTION_INTERVAL_SECONDS,
  };
}

// ============ Format Helpers ============

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}:${secs.toString().padStart(2, "0")}`;
}

export function formatTimeRemaining(seconds: number): string {
  if (seconds <= 0) return "0:00";
  return formatDuration(seconds);
}
