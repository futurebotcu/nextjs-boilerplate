"use client";

/**
 * React Hook for Video Call Functionality
 *
 * Manages the complete video call lifecycle including:
 * - Socket.io connection and authentication
 * - WebRTC peer connection
 * - Call state management
 * - Icebreaker question handling
 * - Verdict navigation
 */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  connectSocket,
  disconnectSocket,
  getSocket,
  joinCall,
  leaveCall,
  markReady,
  endCall as socketEndCall,
  sendOffer,
  sendAnswer,
  sendIceCandidate,
  setupCallListeners,
  isConnected,
  formatDuration,
} from "./client";
import { IcebreakerQuestion, CallEndReason, CALL_DURATION } from "./types";

// ============ Types ============

export interface CallState {
  status: "disconnected" | "connecting" | "waiting" | "ready" | "active" | "ended";
  partnerId: string | null;
  partnerName: string | null;
  partnerPhotoUrl: string | null;
  partnerReady: boolean;
  elapsedSeconds: number;
  remainingSeconds: number;
  currentQuestion: IcebreakerQuestion | null;
  allQuestions: IcebreakerQuestion[];
  questionNumber: number;
  totalQuestions: number;
  callEndReason: CallEndReason | null;
  canSubmitVerdict: boolean;
  error: string | null;
}

export interface UseVideoCallOptions {
  matchId: string;
  token: string;
  onVerdictRequired?: (matchId: string, canSubmit: boolean) => void;
  onCallEnded?: (duration: number, reason: CallEndReason) => void;
}

export interface UseVideoCallReturn {
  callState: CallState;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  setReady: () => void;
  endCall: () => void;
  formattedTime: string;
  formattedRemaining: string;
}

// ============ WebRTC Configuration ============

const rtcConfig: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ],
};

// ============ Hook Implementation ============

export function useVideoCall({
  matchId,
  token,
  onVerdictRequired,
  onCallEnded,
}: UseVideoCallOptions): UseVideoCallReturn {
  // State
  const [callState, setCallState] = useState<CallState>({
    status: "disconnected",
    partnerId: null,
    partnerName: null,
    partnerPhotoUrl: null,
    partnerReady: false,
    elapsedSeconds: 0,
    remainingSeconds: CALL_DURATION.MAX_SECONDS,
    currentQuestion: null,
    allQuestions: [],
    questionNumber: 0,
    totalQuestions: 0,
    callEndReason: null,
    canSubmitVerdict: false,
    error: null,
  });

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  // Refs
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const pendingCandidates = useRef<RTCIceCandidateInit[]>([]);

  // ============ Media Stream Setup ============

  const setupMediaStream = useCallback(async (): Promise<MediaStream> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error("[VideoCall] Failed to get media stream:", error);
      setCallState(prev => ({ ...prev, error: "Kamera veya mikrofon erişimi reddedildi" }));
      throw error;
    }
  }, []);

  // ============ WebRTC Setup ============

  const setupPeerConnection = useCallback((stream: MediaStream) => {
    const pc = new RTCPeerConnection(rtcConfig);

    // Add local tracks
    stream.getTracks().forEach(track => {
      pc.addTrack(track, stream);
    });

    // Handle incoming tracks
    pc.ontrack = (event) => {
      console.log("[VideoCall] Remote track received");
      setRemoteStream(event.streams[0]);
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendIceCandidate(matchId, event.candidate);
      }
    };

    // Handle connection state
    pc.onconnectionstatechange = () => {
      console.log("[VideoCall] Connection state:", pc.connectionState);
      if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
        setCallState(prev => ({ ...prev, error: "Bağlantı kesildi" }));
      }
    };

    // Handle ICE connection state
    pc.oniceconnectionstatechange = () => {
      console.log("[VideoCall] ICE connection state:", pc.iceConnectionState);
    };

    peerConnection.current = pc;
    return pc;
  }, [matchId]);

  // ============ Socket Event Handlers ============

  useEffect(() => {
    if (callState.status === "disconnected") return;

    const cleanup = setupCallListeners({
      onAuthSuccess: ({ userId, name }) => {
        console.log("[VideoCall] Authenticated:", name);
        joinCall(matchId);
        setCallState(prev => ({ ...prev, status: "waiting" }));
      },

      onAuthError: ({ message }) => {
        console.error("[VideoCall] Auth error:", message);
        setCallState(prev => ({ ...prev, status: "disconnected", error: message }));
      },

      onUserJoined: ({ userId, name, photoUrl }) => {
        console.log("[VideoCall] Partner joined:", name);
        setCallState(prev => ({
          ...prev,
          partnerId: userId,
          partnerName: name,
          partnerPhotoUrl: photoUrl,
        }));
      },

      onUserLeft: ({ userId }) => {
        console.log("[VideoCall] Partner left:", userId);
        setCallState(prev => ({
          ...prev,
          partnerReady: false,
        }));
      },

      onUserReady: ({ userId }) => {
        console.log("[VideoCall] Partner ready:", userId);
        setCallState(prev => ({ ...prev, partnerReady: true }));
      },

      onCallStarted: async ({ startedAt, maxDurationSeconds }) => {
        console.log("[VideoCall] Call started");
        setCallState(prev => ({
          ...prev,
          status: "active",
          remainingSeconds: maxDurationSeconds,
        }));

        // Create and send offer (initiator)
        if (peerConnection.current && callState.partnerId) {
          try {
            const offer = await peerConnection.current.createOffer();
            await peerConnection.current.setLocalDescription(offer);
            sendOffer(matchId, offer);
          } catch (error) {
            console.error("[VideoCall] Failed to create offer:", error);
          }
        }
      },

      onCallEnded: ({ endedAt, durationSeconds, reason }) => {
        console.log("[VideoCall] Call ended:", reason, durationSeconds);
        setCallState(prev => ({
          ...prev,
          status: "ended",
          callEndReason: reason,
          elapsedSeconds: durationSeconds,
        }));
        onCallEnded?.(durationSeconds, reason);
      },

      onTimerUpdate: ({ elapsedSeconds, remainingSeconds }) => {
        setCallState(prev => ({
          ...prev,
          elapsedSeconds,
          remainingSeconds,
        }));
      },

      onIcebreakerQuestion: ({ question, questionNumber, totalQuestions }) => {
        console.log("[VideoCall] New icebreaker:", question.question);
        setCallState(prev => ({
          ...prev,
          currentQuestion: question,
          questionNumber,
          totalQuestions,
          allQuestions: [...prev.allQuestions, question],
        }));
      },

      onAllQuestions: ({ questions }) => {
        setCallState(prev => ({
          ...prev,
          allQuestions: questions,
          totalQuestions: questions.length,
        }));
      },

      onVerdictRequired: ({ matchId: mId, callDuration, canSubmitVerdict }) => {
        console.log("[VideoCall] Verdict required:", canSubmitVerdict);
        setCallState(prev => ({ ...prev, canSubmitVerdict }));
        onVerdictRequired?.(mId, canSubmitVerdict);
      },

      onRTCOffer: async ({ userId, offer }) => {
        console.log("[VideoCall] Received offer from:", userId);
        if (peerConnection.current) {
          try {
            await peerConnection.current.setRemoteDescription(new RTCSessionDescription(offer));

            // Process pending ICE candidates
            for (const candidate of pendingCandidates.current) {
              await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
            }
            pendingCandidates.current = [];

            const answer = await peerConnection.current.createAnswer();
            await peerConnection.current.setLocalDescription(answer);
            sendAnswer(matchId, answer);
          } catch (error) {
            console.error("[VideoCall] Failed to handle offer:", error);
          }
        }
      },

      onRTCAnswer: async ({ userId, answer }) => {
        console.log("[VideoCall] Received answer from:", userId);
        if (peerConnection.current) {
          try {
            await peerConnection.current.setRemoteDescription(new RTCSessionDescription(answer));

            // Process pending ICE candidates
            for (const candidate of pendingCandidates.current) {
              await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
            }
            pendingCandidates.current = [];
          } catch (error) {
            console.error("[VideoCall] Failed to handle answer:", error);
          }
        }
      },

      onRTCIceCandidate: async ({ userId, candidate }) => {
        if (peerConnection.current?.remoteDescription) {
          try {
            await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (error) {
            console.error("[VideoCall] Failed to add ICE candidate:", error);
          }
        } else {
          // Queue candidate for later
          pendingCandidates.current.push(candidate);
        }
      },

      onError: ({ code, message }) => {
        console.error("[VideoCall] Error:", code, message);
        setCallState(prev => ({ ...prev, error: message }));
      },
    });

    return cleanup;
  }, [callState.status, callState.partnerId, matchId, onCallEnded, onVerdictRequired]);

  // ============ Actions ============

  const connect = useCallback(async () => {
    try {
      setCallState(prev => ({ ...prev, status: "connecting", error: null }));

      // Setup media stream
      const stream = await setupMediaStream();

      // Setup peer connection
      setupPeerConnection(stream);

      // Connect socket
      connectSocket(token);
    } catch (error) {
      setCallState(prev => ({
        ...prev,
        status: "disconnected",
        error: "Bağlantı kurulamadı",
      }));
    }
  }, [token, setupMediaStream, setupPeerConnection]);

  const disconnect = useCallback(() => {
    // Leave call room
    leaveCall(matchId);

    // Close peer connection
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }

    // Stop local stream
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }

    // Reset remote stream
    setRemoteStream(null);

    // Disconnect socket
    disconnectSocket();

    // Reset state
    setCallState({
      status: "disconnected",
      partnerId: null,
      partnerName: null,
      partnerPhotoUrl: null,
      partnerReady: false,
      elapsedSeconds: 0,
      remainingSeconds: CALL_DURATION.MAX_SECONDS,
      currentQuestion: null,
      allQuestions: [],
      questionNumber: 0,
      totalQuestions: 0,
      callEndReason: null,
      canSubmitVerdict: false,
      error: null,
    });
  }, [matchId, localStream]);

  const setReady = useCallback(() => {
    markReady(matchId);
    setCallState(prev => ({ ...prev, status: "ready" }));
  }, [matchId]);

  const endCallAction = useCallback(() => {
    socketEndCall(matchId);
  }, [matchId]);

  // ============ Cleanup ============

  useEffect(() => {
    return () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
      if (peerConnection.current) {
        peerConnection.current.close();
      }
    };
  }, [localStream]);

  // ============ Return ============

  return {
    callState,
    localStream,
    remoteStream,
    isConnected: isConnected(),
    connect,
    disconnect,
    setReady,
    endCall: endCallAction,
    formattedTime: formatDuration(callState.elapsedSeconds),
    formattedRemaining: formatDuration(callState.remainingSeconds),
  };
}

export default useVideoCall;
